/**
 * Telemetry and logging utility for the Agent Dashboard.
 *
 * Instantiates the StructuredLogger and TelemetryTracker from the shared
 * telemetry package. Configures the default appName as 'agent-dashboard'.
 */

import { StructuredLogger, TelemetryTracker } from 'telemetry';

// Retrieve default session context if stored (in production this could link to global tracing)
const defaultContext = {
  appName: 'agent-dashboard',
  releaseVersion: '1.0.0',
};

/**
 * Standard structured logger for tracking system operations,
 * failures, and state transitions.
 */
export const logger = new StructuredLogger({
  context: defaultContext,
  minLevel: 'debug',
  onLog: () => {
    // In production, this can send log payloads to a centralized log collector (e.g. OpenTelemetry collector, Datadog)
    // For now, it logs to the developer console via default StructuredLogger handling.
  },
});

/**
 * Telemetry event tracker for auditing business outcomes
 * (e.g. accepted sessions, availability updates, suggestion triggers).
 * Scrubbs PII values automatically.
 */
export const tracker = new TelemetryTracker({
  appName: defaultContext.appName,
  releaseVersion: defaultContext.releaseVersion,
  enabled: true,
  onEvent: () => {
    // In production, dispatch metrics/traces via OpenTelemetry or custom gateway endpoints
  },
});
