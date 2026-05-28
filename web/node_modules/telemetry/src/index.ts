/**
 * EngageFlow Telemetry Package
 *
 * Frontend observability without PII leakage. Provides structured logging,
 * event tracking, and PII-safe property scrubbing.
 */

export { TelemetryTracker, type TelemetryTrackerConfig } from './tracker';
export { StructuredLogger, type LoggerConfig } from './logger';

export type {
  CustomerWidgetEvent,
  AgentDashboardEvent,
  TelemetryEventName,
  TelemetryProperties,
  LogLevel,
  LogContext,
  LogEntry,
} from './types';

export { PII_FIELD_NAMES } from './types';
