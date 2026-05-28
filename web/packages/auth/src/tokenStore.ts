/**
 * In-memory token store for the customer widget.
 *
 * Security: Tokens are stored in memory only (never localStorage, sessionStorage,
 * or cookies). This means tokens are lost on page refresh, which is acceptable
 * for the customer widget where sessions are short-lived.
 *
 * Architecture decision: Using in-memory storage prevents XSS-based token theft.
 * The widget is expected to receive a fresh entry token from the embedding page
 * on each load.
 */

import type { WidgetAuthContext, WidgetInitConfig } from './types';

let currentAuth: WidgetAuthContext | null = null;

/**
 * Initialize the auth context from widget configuration.
 * Called once during widget bootstrap.
 */
export function initializeAuth(config: WidgetInitConfig): WidgetAuthContext {
  const auth: WidgetAuthContext = {
    tenantId: config.tenantId,
    entryToken: config.entryToken ?? '',
    entryPoint: config.entryPoint ?? 'WEB_WIDGET',
    customerId: undefined,
    tokenExpiry: undefined,
  };

  currentAuth = auth;
  return auth;
}

/**
 * Get the current auth context.
 * Returns null if the widget has not been initialized.
 */
export function getAuth(): WidgetAuthContext | null {
  return currentAuth;
}

/**
 * Check if the current entry token is still valid.
 * A missing token or expired token returns false.
 */
export function isTokenValid(): boolean {
  if (!currentAuth || !currentAuth.entryToken) {
    return false;
  }

  if (currentAuth.tokenExpiry) {
    const expiryDate = new Date(currentAuth.tokenExpiry);
    return expiryDate.getTime() > Date.now();
  }

  // If no expiry is set, assume valid (backend will reject if invalid)
  return currentAuth.entryToken.length > 0;
}

/**
 * Get authorization headers for API requests.
 * Includes tenant ID and entry token where available.
 */
export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  if (currentAuth) {
    headers['X-Tenant-Id'] = currentAuth.tenantId;

    if (currentAuth.entryToken) {
      headers['Authorization'] = `Bearer ${currentAuth.entryToken}`;
    }
  }

  return headers;
}

/**
 * Clear the auth context. Called during widget cleanup.
 */
export function clearAuth(): void {
  currentAuth = null;
}

/**
 * Update the auth context with validated token information
 * (e.g., after backend token validation returns customerId and expiry).
 */
export function updateAuth(updates: Partial<WidgetAuthContext>): void {
  if (currentAuth) {
    currentAuth = { ...currentAuth, ...updates };
  }
}
