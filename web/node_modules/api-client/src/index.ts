/**
 * EngageFlow API Client Package
 *
 * Provides a typed, observable HTTP client for all frontend applications.
 * Includes correlation ID tracking, idempotency support, retry logic for
 * transient errors, and structured error handling.
 *
 * @example
 * ```ts
 * import { ApiClient, isTransientApiError, type ApiClientConfig } from 'api-client';
 *
 * const client = new ApiClient({
 *   baseUrl: 'http://localhost:8080',
 *   onRequest: ({ path, init }) => {
 *     init.headers = { ...init.headers, 'Authorization': `Bearer ${token}` };
 *     return init;
 *   },
 * });
 *
 * const session = await client.post('/api/v1/sessions', payload, {
 *   idempotencyKey: crypto.randomUUID(),
 * });
 * ```
 */

// Client
export { ApiClient } from './client';

// Errors
export { ApiError, isApiError, isTransientApiError, createNetworkError } from './errors';

// Types
export type {
  HttpMethod,
  RetryConfig,
  RequestOptions,
  ApiErrorResponse,
  PaginatedResponse,
  ApiClientConfig,
} from './types';

export { TRANSIENT_STATUS_CODES, DEFAULT_RETRY_CONFIG } from './types';
