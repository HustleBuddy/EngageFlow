/**
 * Common types shared across all customer widget features.
 */

/** Widget flow state machine states. */
export type WidgetFlowState =
  | 'INITIALIZING'
  | 'CONSENT'
  | 'SESSION_FORM'
  | 'SESSION_CREATING'
  | 'WAITING_FOR_ROUTING'
  | 'JOINING'
  | 'IN_CALL'
  | 'RECONNECTING'
  | 'POST_CALL'
  | 'COMPLETED'
  | 'ERROR';

/** Typed async state for discriminated UI rendering. */
export type AsyncState<T> =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: T }
  | { readonly status: 'error'; readonly error: AppError }
  | { readonly status: 'degraded'; readonly reason: string; readonly data?: T };

/** Platform error structure for UI error rendering. */
export type AppError = {
  readonly code: string;
  readonly message: string;
  readonly correlationId?: string;
  readonly isRetryable: boolean;
};

/** Session type options available to customers. */
export type SessionType = 'VIDEO' | 'AUDIO';

/** Communication channel. */
export type Channel = 'WEB' | 'MOBILE' | 'QR_CODE' | 'CAMPAIGN_LINK' | 'SUPPORT_LINK';

/** Engagement session status from the backend. */
export type EngagementSessionStatus =
  | 'CREATED'
  | 'WAITING'
  | 'ACTIVE'
  | 'WAITING_FOR_ROUTING'
  | 'AI_ACTIVE'
  | 'WAITING_FOR_AGENT'
  | 'AGENT_ACTIVE'
  | 'WRAP_UP'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

/** Map session status to human-readable labels. */
export const SESSION_STATUS_LABELS: Record<EngagementSessionStatus, string> = {
  CREATED: 'Session Created',
  WAITING: 'Finding an Advisor',
  ACTIVE: 'Connected to Agent',
  WAITING_FOR_ROUTING: 'Finding an Advisor',
  AI_ACTIVE: 'AI Assistant Active',
  WAITING_FOR_AGENT: 'Waiting for Agent',
  AGENT_ACTIVE: 'Connected to Agent',
  WRAP_UP: 'Wrapping Up',
  COMPLETED: 'Session Completed',
  FAILED: 'Session Failed',
  CANCELLED: 'Session Cancelled',
};

/** Map session status to badge variant. */
export const SESSION_STATUS_VARIANTS: Record<EngagementSessionStatus, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  CREATED: 'info',
  WAITING: 'warning',
  ACTIVE: 'success',
  WAITING_FOR_ROUTING: 'warning',
  AI_ACTIVE: 'info',
  WAITING_FOR_AGENT: 'warning',
  AGENT_ACTIVE: 'success',
  WRAP_UP: 'neutral',
  COMPLETED: 'success',
  FAILED: 'error',
  CANCELLED: 'neutral',
};
