/**
 * Telemetry event tracker for the EngageFlow platform.
 *
 * Provides a safe, PII-scrubbing event tracking interface for frontend
 * observability. In development, events are logged to console. In production,
 * the tracker is pluggable for any analytics provider.
 *
 * Security: All properties are scrubbed against a known PII field blocklist
 * before being emitted. This prevents accidental PII leakage in analytics.
 */

import { PII_FIELD_NAMES, type TelemetryEventName, type TelemetryProperties } from './types';

/** Configuration for the telemetry tracker. */
export type TelemetryTrackerConfig = {
  readonly appName: string;
  readonly releaseVersion?: string;
  readonly enabled?: boolean;
  /** Custom event sink for production analytics integration. */
  readonly onEvent?: (eventName: string, properties: TelemetryProperties) => void;
};

export class TelemetryTracker {
  private readonly config: TelemetryTrackerConfig;
  private readonly isDev: boolean;

  constructor(config: TelemetryTrackerConfig) {
    this.config = config;
    this.isDev = typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  }

  /**
   * Track a telemetry event with optional properties.
   * Properties are automatically scrubbed for PII before emission.
   */
  public track(eventName: TelemetryEventName, properties?: TelemetryProperties): void {
    if (this.config.enabled === false) return;

    const safeProperties = this.scrubProperties({
      ...properties,
      app_name: this.config.appName,
      release_version: this.config.releaseVersion,
      timestamp: new Date().toISOString(),
    });

    // Development: log to console with visual formatting
    if (this.isDev) {
      console.log(
        `%c📊 [Telemetry] ${eventName}`,
        'color: #a78bfa; font-weight: 600;',
        safeProperties,
      );
    }

    // Production: delegate to configured event sink
    if (this.config.onEvent) {
      try {
        this.config.onEvent(eventName, safeProperties);
      } catch {
        // Telemetry failures must never crash the application
      }
    }
  }

  /**
   * Track an error event with sanitized error information.
   * Never includes stack traces, tokens, or PII.
   */
  public trackError(
    eventName: TelemetryEventName,
    error: unknown,
    properties?: TelemetryProperties,
  ): void {
    const errorInfo: TelemetryProperties = {
      error_type: error instanceof Error ? error.name : 'UnknownError',
      error_message: error instanceof Error
        ? this.truncateMessage(error.message, 200)
        : 'An unexpected error occurred',
    };

    this.track(eventName, { ...errorInfo, ...properties });
  }

  /**
   * Remove PII-sensitive fields from properties before emission.
   */
  private scrubProperties(properties: TelemetryProperties): TelemetryProperties {
    const scrubbed: Record<string, string | number | boolean | undefined> = {};

    for (const [key, value] of Object.entries(properties)) {
      if (PII_FIELD_NAMES.has(key)) {
        scrubbed[key] = '[REDACTED]';
      } else {
        scrubbed[key] = value;
      }
    }

    return scrubbed;
  }

  /**
   * Truncate error messages to prevent excessively large telemetry payloads.
   */
  private truncateMessage(message: string, maxLength: number): string {
    if (message.length <= maxLength) return message;
    return `${message.substring(0, maxLength)}...`;
  }
}
