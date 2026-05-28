/**
 * Shared API types for the EngageFlow API client.
 *
 * These types define the contract between frontend applications and the
 * API Gateway. All types are designed to be backend-agnostic and safe
 * for use across customer-widget, agent-dashboard, and admin-portal.
 */

/** HTTP methods supported by the API client. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Configuration for API client retry behavior. */
export type RetryConfig = {
  /** Maximum number of retry attempts for transient errors. Default: 2. */
  readonly maxRetries: number;
  /** Base delay in milliseconds for exponential backoff. Default: 1000. */
  readonly baseDelayMs: number;
  /** Maximum delay in milliseconds between retries. Default: 10000. */
  readonly maxDelayMs: number;
};

/** Options for individual API requests. */
export type RequestOptions = {
  readonly method?: HttpMethod;
  readonly headers?: Record<string, string>;
  readonly body?: unknown;
  readonly idempotencyKey?: string;
  readonly signal?: AbortSignal;
  /** Override default retry config for this request. */
  readonly retry?: Partial<RetryConfig>;
};

/** Standardized API error response structure from the gateway. */
export type ApiErrorResponse = {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: ReadonlyArray<{
      readonly field?: string;
      readonly reason: string;
    }>;
  };
  readonly correlationId: string;
  readonly timestamp: string;
};

/** Paginated response envelope. */
export type PaginatedResponse<T> = {
  readonly data: ReadonlyArray<T>;
  readonly pagination: {
    readonly page: number;
    readonly size: number;
    readonly totalElements: number;
    readonly totalPages: number;
  };
};

/** API client configuration. */
export type ApiClientConfig = {
  /** Base URL of the API Gateway. */
  readonly baseUrl: string;
  /** Default headers applied to every request. */
  readonly defaultHeaders?: Record<string, string>;
  /** Default retry configuration. */
  readonly retry?: RetryConfig;
  /** Request interceptor for auth header injection, etc. */
  readonly onRequest?: (options: {
    path: string;
    init: RequestInit;
  }) => RequestInit;
  /** Response interceptor for logging, metrics, etc. */
  readonly onResponse?: (response: Response, correlationId: string) => void;
  /** Error interceptor for centralized error handling. */
  readonly onError?: (error: ApiErrorResponse) => void;
};

/** Transient HTTP status codes that are safe to retry. */
export const TRANSIENT_STATUS_CODES: ReadonlySet<number> = new Set([
  408, // Request Timeout
  429, // Too Many Requests
  502, // Bad Gateway
  503, // Service Unavailable
  504, // Gateway Timeout
]);

/** Default retry configuration. */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 2,
  baseDelayMs: 1000,
  maxDelayMs: 10000,
} as const;
