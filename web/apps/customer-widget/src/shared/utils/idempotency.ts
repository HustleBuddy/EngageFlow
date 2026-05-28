/**
 * Idempotency key generation utility.
 *
 * Uses crypto.randomUUID() for unique, collision-resistant keys.
 * These keys are sent as Idempotency-Key headers for safe command retries.
 */

/**
 * Generate a unique idempotency key for API commands.
 * Uses the Web Crypto API for secure random UUID generation.
 */
export function createIdempotencyKey(): string {
  return crypto.randomUUID();
}
