/**
 * EngageFlow Auth Package
 *
 * Lightweight authentication utilities for the customer widget.
 * Provides in-memory token storage and auth header generation.
 */

export {
  initializeAuth,
  getAuth,
  isTokenValid,
  getAuthHeaders,
  clearAuth,
  updateAuth,
} from './tokenStore';

export type {
  WidgetAuthContext,
  EntryPoint,
  WidgetInitConfig,
} from './types';
