/**
 * Widget configuration hook.
 *
 * Reads widget initialization config from a global variable or
 * data attributes on the root element. This allows the embedding
 * page to pass configuration to the widget without URL parameters.
 *
 * Usage in embedding page:
 * ```html
 * <div id="root"
 *   data-tenant-id="8d0938f0-..."
 *   data-api-base-url="https://api.example.com"
 *   data-entry-token="eyJ..."
 * ></div>
 * ```
 *
 * Or via global config:
 * ```js
 * window.__ENGAGEFLOW_CONFIG__ = {
 *   tenantId: '8d0938f0-...',
 *   apiBaseUrl: 'https://api.example.com',
 * };
 * ```
 */

import { useMemo } from 'react';
import type { WidgetInitConfig } from 'auth';

/** Global config type declaration. */
declare global {
  interface Window {
    __ENGAGEFLOW_CONFIG__?: Partial<WidgetInitConfig>;
  }
}

/** Default configuration for local development. */
const DEV_DEFAULTS: WidgetInitConfig = {
  tenantId: '8d0938f0-9e33-4fd5-b742-0ecb75fd8538',
  apiBaseUrl: import.meta.env.VITE_API_URL ?? '',
  wsBaseUrl: import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080/ws',
  entryPoint: 'WEB_WIDGET',
  customerDisplayName: 'Customer',
  entryToken: 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJjdXN0b21lciIsInRlbmFudElkIjoiOGQwOTM4ZjAtOWUzMy00ZmQ1LWI3NDItMGVjYjc1ZmQ4NTM4Iiwicm9sZXMiOlsiQ1VTVE9NRVIiXSwiaWF0IjoxNzc5OTcyNzk5LCJleHAiOjQ5MzM1NzI3OTl9.2jh7hGDk8UcIJwW3v2Y7b7YAQCt_GnhoE0MykBTmV1ThP4htz8-YcD31aIyLu7UH9oAk5U7WtdaSWVqyQiT1qg',
};

/**
 * Read widget configuration from the DOM or global variable.
 * Falls back to development defaults in local environment.
 */
function readConfig(): WidgetInitConfig {
  // Priority 1: Global config object
  if (window.__ENGAGEFLOW_CONFIG__) {
    return {
      ...DEV_DEFAULTS,
      ...window.__ENGAGEFLOW_CONFIG__,
    };
  }

  // Priority 2: Data attributes on root element
  const root = document.getElementById('root');
  if (root) {
    const tenantId = root.dataset['tenantId'];
    const apiBaseUrl = root.dataset['apiBaseUrl'];
    const entryToken = root.dataset['entryToken'];
    const wsBaseUrl = root.dataset['wsBaseUrl'];

    if (tenantId && apiBaseUrl) {
      return {
        tenantId,
        apiBaseUrl,
        entryToken,
        wsBaseUrl: wsBaseUrl ?? DEV_DEFAULTS.wsBaseUrl,
        entryPoint: 'WEB_WIDGET',
        customerDisplayName: root.dataset['customerName'] ?? 'Customer',
      };
    }
  }

  // Fallback: development defaults
  return DEV_DEFAULTS;
}

/**
 * Hook that provides the widget initialization configuration.
 * The config is read once and memoized for the widget lifetime.
 */
export function useWidgetConfig(): WidgetInitConfig {
  return useMemo(() => readConfig(), []);
}
