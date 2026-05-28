/**
 * Auth context types for the EngageFlow customer widget.
 *
 * The customer widget uses signed entry tokens for authentication.
 * These tokens are validated against the backend before session creation.
 */

/** Widget authentication context. */
export type WidgetAuthContext = {
  /** Tenant ID resolved from the entry token or domain. */
  readonly tenantId: string;
  /** Signed entry token provided at widget initialization. */
  readonly entryToken: string;
  /** Token expiration timestamp (ISO 8601). */
  readonly tokenExpiry?: string;
  /** Customer identifier embedded in the entry token. */
  readonly customerId?: string;
  /** Entry point type for analytics and routing. */
  readonly entryPoint: EntryPoint;
};

/** How the customer entered the widget. */
export type EntryPoint =
  | 'WEB_WIDGET'
  | 'MOBILE_APP'
  | 'QR_CODE'
  | 'CAMPAIGN_LINK'
  | 'SUPPORT_LINK';

/** Widget initialization configuration. */
export type WidgetInitConfig = {
  /** Tenant ID (required if not embedded in entry token). */
  readonly tenantId: string;
  /** API Gateway base URL. */
  readonly apiBaseUrl: string;
  /** WebSocket server URL for realtime updates. */
  readonly wsBaseUrl?: string;
  /** Signed entry token from the embedding page. */
  readonly entryToken?: string;
  /** Entry point type. Default: 'WEB_WIDGET'. */
  readonly entryPoint?: EntryPoint;
  /** Optional customer display name for Jitsi. */
  readonly customerDisplayName?: string;
  /** Optional theme overrides. */
  readonly theme?: {
    readonly primaryColor?: string;
    readonly accentColor?: string;
  };
};
