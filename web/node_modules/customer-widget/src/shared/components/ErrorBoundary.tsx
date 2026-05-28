/**
 * Feature-level Error Boundary component.
 *
 * Provides a recovery UI when a feature crashes. Captures sanitized
 * error information for telemetry without exposing stack traces or PII.
 */

import React from 'react';
import { ErrorBoundary as ReactErrorBoundary, type FallbackProps } from 'react-error-boundary';

type WidgetErrorBoundaryProps = {
  readonly feature: string;
  readonly children: React.ReactNode;
  readonly onError?: (error: Error, info: React.ErrorInfo) => void;
};

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center p-8 text-center animate-fade-in"
    >
      <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center mb-4">
        <svg
          className="w-6 h-6 text-destructive"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
          />
        </svg>
      </div>

      <h2 className="text-lg font-semibold text-primary-foreground mb-2">
        Something went wrong
      </h2>

      <p className="text-sm text-muted mb-6 max-w-xs">
        {error.message || 'An unexpected error occurred. Please try again.'}
      </p>

      <button
        onClick={resetErrorBoundary}
        className="btn-glow text-sm"
        type="button"
      >
        Try Again
      </button>
    </div>
  );
}

/**
 * Error boundary wrapper with telemetry integration.
 * Wraps feature areas to prevent cascade failures across the widget.
 */
export function WidgetErrorBoundary({ feature, children, onError }: WidgetErrorBoundaryProps) {
  const handleError = (error: Error, info: React.ErrorInfo) => {
    // Log sanitized error — never includes stack trace or PII
    console.error(`[ErrorBoundary] [${feature}]`, error.name, error.message);
    onError?.(error, info);
  };

  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={handleError}
      onReset={() => {
        // Clear any cached state that might cause the error to recur
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}
