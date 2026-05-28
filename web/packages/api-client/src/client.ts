/**
 * Enhanced API client for the EngageFlow platform.
 *
 * Features:
 * - Automatic correlation ID generation and propagation
 * - Idempotency key support for safe command retries
 * - Exponential backoff retry for transient errors (429, 502, 503, 504)
 * - AbortSignal support for request cancellation
 * - Request/response interceptors for auth injection and observability
 * - Structured error objects with ApiError class
 *
 * Architecture decision: This client is intentionally thin. It handles HTTP
 * concerns only. Business logic (session creation, join flows) belongs in
 * feature-level API wrappers that call this client.
 */

import { ApiError, createNetworkError } from './errors';
import {
  type ApiClientConfig,
  type ApiErrorResponse,
  type RequestOptions,
  type RetryConfig,
  DEFAULT_RETRY_CONFIG,
  TRANSIENT_STATUS_CODES,
} from './types';

export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly retryConfig: RetryConfig;
  private readonly onRequest?: ApiClientConfig['onRequest'];
  private readonly onResponse?: ApiClientConfig['onResponse'];
  private readonly onError?: ApiClientConfig['onError'];

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.defaultHeaders = config.defaultHeaders ?? {};
    this.retryConfig = config.retry ?? DEFAULT_RETRY_CONFIG;
    this.onRequest = config.onRequest;
    this.onResponse = config.onResponse;
    this.onError = config.onError;
  }

  /**
   * Execute an HTTP request with retry, correlation tracking, and error handling.
   */
  public async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const correlationId = crypto.randomUUID();
    const retryConfig = { ...this.retryConfig, ...options.retry };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Correlation-Id': correlationId,
      ...this.defaultHeaders,
      ...options.headers,
    };

    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    let init: RequestInit = {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    };

    // Apply request interceptor (e.g., auth header injection)
    if (this.onRequest) {
      init = this.onRequest({ path, init });
    }

    return this.executeWithRetry<T>(path, init, correlationId, retryConfig);
  }

  /**
   * Convenience method for GET requests.
   */
  public get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  /**
   * Convenience method for POST requests.
   */
  public post<T>(
    path: string,
    body: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  /**
   * Convenience method for PUT requests.
   */
  public put<T>(
    path: string,
    body: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  /**
   * Convenience method for DELETE requests.
   */
  public delete<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  private async executeWithRetry<T>(
    path: string,
    init: RequestInit,
    correlationId: string,
    retryConfig: RetryConfig,
    attempt: number = 0,
  ): Promise<T> {
    try {
      const url = `${this.baseUrl}${path}`;
      const response = await fetch(url, init);

      // Notify response interceptor
      this.onResponse?.(response, correlationId);

      if (!response.ok) {
        const errorResponse = await this.parseErrorResponse(response, correlationId);
        const apiError = new ApiError(response.status, errorResponse);

        // Retry transient errors if attempts remain
        if (
          TRANSIENT_STATUS_CODES.has(response.status) &&
          attempt < retryConfig.maxRetries
        ) {
          const delayMs = this.calculateBackoff(attempt, retryConfig, response);
          await this.delay(delayMs, init.signal as AbortSignal | undefined);
          return this.executeWithRetry<T>(path, init, correlationId, retryConfig, attempt + 1);
        }

        // Notify error interceptor
        this.onError?.(errorResponse);

        throw apiError;
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    } catch (error: unknown) {
      // Re-throw ApiError as-is
      if (error instanceof ApiError) {
        throw error;
      }

      // Abort signal cancellations should not be retried
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }

      // Network errors (fetch failure) — retry if attempts remain
      if (attempt < retryConfig.maxRetries) {
        const delayMs = this.calculateBackoff(attempt, retryConfig);
        await this.delay(delayMs, init.signal as AbortSignal | undefined);
        return this.executeWithRetry<T>(path, init, correlationId, retryConfig, attempt + 1);
      }

      throw createNetworkError(correlationId);
    }
  }

  /**
   * Parse error response body, falling back to a generic structure
   * if the response body is not valid JSON.
   */
  private async parseErrorResponse(
    response: Response,
    correlationId: string,
  ): Promise<ApiErrorResponse> {
    try {
      const body = await response.json();

      // Validate expected error structure
      if (body?.error?.code && body?.error?.message) {
        return {
          error: {
            code: body.error.code,
            message: body.error.message,
            details: Array.isArray(body.error.details) ? body.error.details : undefined,
          },
          correlationId: body.correlationId ?? correlationId,
          timestamp: body.timestamp ?? new Date().toISOString(),
        };
      }

      return this.createGenericErrorResponse(response.status, correlationId);
    } catch {
      return this.createGenericErrorResponse(response.status, correlationId);
    }
  }

  private createGenericErrorResponse(
    status: number,
    correlationId: string,
  ): ApiErrorResponse {
    return {
      error: {
        code: 'HTTP_ERROR',
        message: `Request failed with status ${status}`,
      },
      correlationId,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Calculate exponential backoff delay with jitter.
   * Respects Retry-After header if present (for 429 responses).
   */
  private calculateBackoff(
    attempt: number,
    config: RetryConfig,
    response?: Response,
  ): number {
    // Respect Retry-After header for rate limiting
    if (response) {
      const retryAfter = response.headers.get('Retry-After');
      if (retryAfter) {
        const seconds = parseInt(retryAfter, 10);
        if (!isNaN(seconds)) {
          return Math.min(seconds * 1000, config.maxDelayMs);
        }
      }
    }

    // Exponential backoff with jitter
    const exponentialDelay = config.baseDelayMs * Math.pow(2, attempt);
    const jitter = Math.random() * config.baseDelayMs * 0.5;
    return Math.min(exponentialDelay + jitter, config.maxDelayMs);
  }

  /**
   * Delay that can be interrupted by an abort signal.
   */
  private delay(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }

      const timeout = setTimeout(resolve, ms);

      signal?.addEventListener('abort', () => {
        clearTimeout(timeout);
        reject(new DOMException('Aborted', 'AbortError'));
      }, { once: true });
    });
  }
}
