/**
 * Typed API error handling for the EngageFlow platform.
 *
 * Provides structured error objects with correlation IDs, transient error
 * detection for retry logic, and safe error messages for UI rendering.
 */

import { type ApiErrorResponse, TRANSIENT_STATUS_CODES } from './types';

/**
 * Structured API error with platform-specific error code, correlation ID,
 * and transient detection for retry predicates.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly correlationId: string;
  public readonly details: ReadonlyArray<{ field?: string; reason: string }>;
  public readonly timestamp: string;

  constructor(
    status: number,
    errorResponse: ApiErrorResponse,
  ) {
    super(errorResponse.error.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = errorResponse.error.code;
    this.correlationId = errorResponse.correlationId;
    this.details = errorResponse.error.details ?? [];
    this.timestamp = errorResponse.timestamp;
  }

  /**
   * Returns true if this error is transient and the request can be retried.
   * Used as a predicate for TanStack Query retry configuration.
   */
  public isTransient(): boolean {
    return TRANSIENT_STATUS_CODES.has(this.status);
  }

  /**
   * Returns a safe, user-facing error message.
   * Never exposes internal details, correlation IDs, or stack traces.
   */
  public toUserMessage(): string {
    switch (this.status) {
      case 401:
        return 'Your session has expired. Please refresh and try again.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'The requested resource was not found.';
      case 409:
        return 'This action conflicts with the current state. Please refresh.';
      case 422:
        return this.details.length > 0
          ? `Validation error: ${this.details.map(d => d.reason).join(', ')}`
          : 'The provided data is invalid. Please check and try again.';
      case 429:
        return 'Too many requests. Please wait a moment and try again.';
      default:
        if (this.status >= 500) {
          return 'An unexpected error occurred. Please try again later.';
        }
        return this.message || 'Something went wrong. Please try again.';
    }
  }
}

/**
 * Type guard to check if an unknown error is an ApiError.
 * Safe to use in catch blocks and TanStack Query error handlers.
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Predicate for TanStack Query retry configuration.
 * Returns true only for transient API errors that are safe to retry.
 *
 * @example
 * ```ts
 * useQuery({
 *   queryKey: ['session', id],
 *   queryFn: () => getSession(id),
 *   retry: (failureCount, error) => isTransientApiError(error) && failureCount < 2,
 * });
 * ```
 */
export function isTransientApiError(error: unknown): boolean {
  return isApiError(error) && error.isTransient();
}

/**
 * Creates an ApiError from a network failure (no response received).
 */
export function createNetworkError(correlationId: string): ApiError {
  return new ApiError(0, {
    error: {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check your connection.',
    },
    correlationId,
    timestamp: new Date().toISOString(),
  });
}
