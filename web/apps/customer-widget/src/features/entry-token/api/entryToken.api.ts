/**
 * Entry token API wrapper.
 *
 * Validates the signed entry token against the backend to confirm
 * it is valid, not expired, and retrieve associated tenant/customer info.
 */

import { ApiClient } from 'api-client';
import type { EntryTokenValidationResult } from '../types/entryToken.types';

/**
 * Validate an entry token against the backend.
 * Returns validation result with tenant and customer context.
 */
export async function validateEntryToken(
  client: ApiClient,
  entryToken: string,
): Promise<EntryTokenValidationResult> {
  return client.post<EntryTokenValidationResult>(
    '/api/v1/auth/validate-token',
    { token: entryToken },
  );
}
