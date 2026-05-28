/**
 * Connection status bar component.
 *
 * Displays a subtle status indicator at the top of the call view
 * showing connection quality with appropriate colors and labels.
 */

import type { CallConnectionStatus } from '../types/call.types';

type ConnectionStatusBarProps = {
  readonly status: CallConnectionStatus;
};

const STATUS_CONFIG: Record<CallConnectionStatus, { label: string; className: string; icon: string }> = {
  CONNECTING: {
    label: 'Connecting...',
    className: 'bg-info/20 text-info border-info/30',
    icon: '○',
  },
  CONNECTED: {
    label: 'Connected',
    className: 'bg-success/20 text-success border-success/30',
    icon: '●',
  },
  RECONNECTING: {
    label: 'Reconnecting...',
    className: 'bg-warning/20 text-warning border-warning/30 animate-pulse',
    icon: '◐',
  },
  DEGRADED: {
    label: 'Poor Connection',
    className: 'bg-warning/20 text-warning border-warning/30',
    icon: '◑',
  },
  DISCONNECTED: {
    label: 'Disconnected',
    className: 'bg-destructive/20 text-destructive border-destructive/30',
    icon: '○',
  },
};

export function ConnectionStatusBar({ status }: ConnectionStatusBarProps) {
  const config = STATUS_CONFIG[status];

  // Don't show the bar when fully connected (minimal UI)
  if (status === 'CONNECTED') return null;

  return (
    <div
      className={`
        flex items-center justify-center gap-2 px-3 py-1.5
        text-xs font-medium border-b
        ${config.className}
        animate-fade-in
      `}
      role="status"
      aria-live="polite"
      aria-label={`Connection status: ${config.label}`}
    >
      <span aria-hidden="true">{config.icon}</span>
      {config.label}
    </div>
  );
}
