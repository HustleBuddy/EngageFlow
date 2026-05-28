/**
 * Frontend telemetry types for the EngageFlow platform.
 *
 * Defines allowed telemetry event names and property constraints
 * to prevent PII leakage in analytics and error reporting.
 */

/** Allowed telemetry event names for the customer widget. */
export type CustomerWidgetEvent =
  | 'customer_widget_loaded'
  | 'customer_widget_initialized'
  | 'consent_shown'
  | 'consent_granted'
  | 'consent_declined'
  | 'session_create_clicked'
  | 'session_create_succeeded'
  | 'session_create_failed'
  | 'session_join_started'
  | 'session_join_succeeded'
  | 'session_join_failed'
  | 'jitsi_initializing'
  | 'jitsi_joined'
  | 'jitsi_join_failed'
  | 'jitsi_left'
  | 'jitsi_reconnecting'
  | 'jitsi_connection_lost'
  | 'call_audio_toggled'
  | 'call_video_toggled'
  | 'call_hangup_clicked'
  | 'session_completed'
  | 'session_failed'
  | 'error_boundary_triggered'
  | 'realtime_connected'
  | 'realtime_disconnected'
  | 'realtime_reconnecting';

/** Allowed telemetry event names for the agent dashboard. */
export type AgentDashboardEvent =
  | 'agent_dashboard_loaded'
  | 'agent_queue_loaded'
  | 'agent_availability_changed'
  | 'agent_session_accepted'
  | 'agent_session_rejected'
  | 'transcript_realtime_connected'
  | 'transcript_realtime_disconnected'
  | 'ai_suggestion_rendered'
  | 'ai_suggestion_accepted'
  | 'ai_suggestion_dismissed'
  | 'ai_suggestion_edited'
  | 'recording_start_clicked'
  | 'recording_stop_clicked'
  | 'knowledge_upload_started'
  | 'knowledge_upload_completed';

/** Union of all telemetry event names. */
export type TelemetryEventName = CustomerWidgetEvent | AgentDashboardEvent;

/** Properties that can be attached to telemetry events. */
export type TelemetryProperties = Record<string, string | number | boolean | undefined>;

/** Log levels for the structured logger. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** Context attached to every log entry. */
export type LogContext = {
  readonly appName: string;
  readonly correlationId?: string;
  readonly sessionId?: string;
  readonly feature?: string;
  readonly releaseVersion?: string;
};

/** Structured log entry shape. */
export type LogEntry = {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly message: string;
  readonly context: LogContext;
  readonly properties?: TelemetryProperties;
};

/**
 * Field names that are known to contain PII and must be scrubbed
 * before logging or sending telemetry events.
 */
export const PII_FIELD_NAMES: ReadonlySet<string> = new Set([
  'email',
  'phone',
  'phoneNumber',
  'address',
  'ssn',
  'socialSecurityNumber',
  'dateOfBirth',
  'dob',
  'creditCard',
  'cardNumber',
  'jwt',
  'token',
  'accessToken',
  'refreshToken',
  'password',
  'secret',
  'apiKey',
  'transcriptText',
  'promptText',
  'rawPrompt',
  'displayName',
  'customerName',
  'agentName',
]);
