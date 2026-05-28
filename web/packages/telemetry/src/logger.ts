/**
 * Structured logger for the EngageFlow frontend.
 *
 * Produces JSON-structured log entries with consistent context fields
 * (appName, correlationId, sessionId, feature). PII fields are
 * automatically scrubbed from log properties.
 *
 * In development, logs are formatted for readability. In production,
 * logs can be forwarded to a centralized logging service.
 */

import {
  PII_FIELD_NAMES,
  type LogContext,
  type LogEntry,
  type LogLevel,
  type TelemetryProperties,
} from './types';

export type LoggerConfig = {
  readonly context: LogContext;
  readonly minLevel?: LogLevel;
  /** Custom log sink for production logging integration. */
  readonly onLog?: (entry: LogEntry) => void;
};

const LOG_LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const LOG_LEVEL_COLORS: Record<LogLevel, string> = {
  debug: 'color: #6b7280;',
  info: 'color: #3b82f6;',
  warn: 'color: #f59e0b;',
  error: 'color: #ef4444; font-weight: bold;',
};

export class StructuredLogger {
  private readonly config: LoggerConfig;
  private readonly minLevelOrder: number;
  private readonly isDev: boolean;

  constructor(config: LoggerConfig) {
    this.config = config;
    this.minLevelOrder = LOG_LEVEL_ORDER[config.minLevel ?? 'debug'];
    this.isDev = typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  }

  public debug(message: string, properties?: TelemetryProperties): void {
    this.log('debug', message, properties);
  }

  public info(message: string, properties?: TelemetryProperties): void {
    this.log('info', message, properties);
  }

  public warn(message: string, properties?: TelemetryProperties): void {
    this.log('warn', message, properties);
  }

  public error(message: string, error?: unknown, properties?: TelemetryProperties): void {
    const errorProps: TelemetryProperties = {
      ...properties,
    };

    if (error instanceof Error) {
      errorProps['error_name'] = error.name;
      errorProps['error_message'] = error.message;
    }

    this.log('error', message, errorProps);
  }

  /**
   * Create a child logger with additional context (e.g., feature-scoped).
   */
  public child(additionalContext: Partial<LogContext>): StructuredLogger {
    return new StructuredLogger({
      ...this.config,
      context: { ...this.config.context, ...additionalContext },
    });
  }

  private log(level: LogLevel, message: string, properties?: TelemetryProperties): void {
    if (LOG_LEVEL_ORDER[level] < this.minLevelOrder) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: this.config.context,
      properties: properties ? this.scrubProperties(properties) : undefined,
    };

    // Dev: formatted console output
    if (this.isDev) {
      const prefix = `[${level.toUpperCase()}] [${this.config.context.appName}]`;
      const feature = this.config.context.feature ? ` [${this.config.context.feature}]` : '';

      console.log(
        `%c${prefix}${feature} ${message}`,
        LOG_LEVEL_COLORS[level],
        entry.properties ?? '',
      );
    }

    // Production: delegate to log sink
    if (this.config.onLog) {
      try {
        this.config.onLog(entry);
      } catch {
        // Logger failures must never crash the application
      }
    }
  }

  private scrubProperties(properties: TelemetryProperties): TelemetryProperties {
    const scrubbed: Record<string, string | number | boolean | undefined> = {};
    for (const [key, value] of Object.entries(properties)) {
      scrubbed[key] = PII_FIELD_NAMES.has(key) ? '[REDACTED]' : value;
    }
    return scrubbed;
  }
}
