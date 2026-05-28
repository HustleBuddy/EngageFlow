/**
 * Entry token types for widget initialization.
 */

export type EntryTokenValidationResult = {
  readonly valid: boolean;
  readonly tenantId: string;
  readonly customerId?: string;
  readonly expiresAt?: string;
  readonly permissions?: ReadonlyArray<string>;
};
