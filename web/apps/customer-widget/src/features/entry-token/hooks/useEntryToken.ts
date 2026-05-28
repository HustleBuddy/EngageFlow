/**
 * Entry token validation hook.
 *
 * On widget initialization, validates the entry token (if provided)
 * and updates the auth context with the validation result.
 */

import { useQuery } from '@tanstack/react-query';
import { ApiClient, isTransientApiError } from 'api-client';
import { updateAuth } from 'auth';
import { validateEntryToken } from '../api/entryToken.api';

/**
 * Validate the entry token and populate auth context.
 * Skips validation if no entry token is provided (dev mode).
 */
export function useEntryToken(client: ApiClient, entryToken: string | undefined) {
  return useQuery({
    queryKey: ['entry-token', entryToken],
    queryFn: async () => {
      if (!entryToken) {
        // No token provided — allow dev mode without validation
        return { valid: true, tenantId: '', customerId: undefined, expiresAt: undefined };
      }

      const result = await validateEntryToken(client, entryToken);

      if (result.valid) {
        updateAuth({
          customerId: result.customerId,
          tokenExpiry: result.expiresAt,
        });
      }

      return result;
    },
    retry: (failureCount, error) => isTransientApiError(error) && failureCount < 2,
    staleTime: Infinity, // Token validation is a one-time check
  });
}
