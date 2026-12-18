/**
 * Session status badge component.
 *
 * Renders a color-coded badge indicating the current session status
 * with an animated pulse for active/waiting states.
 */

import type { EngagementSessionStatus } from '@/shared/types/common.types';
import { SESSION_STATUS_LABELS, SESSION_STATUS_VARIANTS } from '@/shared/types/common.types';

type SessionStatusBadgeProps = {
  readonly status: EngagementSessionStatus;
};

const VARIANT_CLASSES: Record<string, string> = {
  success: 'badge-success',
  warning: 'badge-warning',
  error: 'badge-error',
  info: 'badge-info',
  neutral: 'badge-neutral',
};

const PULSING_STATUSES: ReadonlySet<EngagementSessionStatus> = new Set([
  'WAITING_FOR_ROUTING',
  'WAITING_FOR_AGENT',
  'AI_ACTIVE',
]);

export function SessionStatusBadge({ status }: SessionStatusBadgeProps) {
  const variant = SESSION_STATUS_VARIANTS[status];
  const label = SESSION_STATUS_LABELS[status];
  const isPulsing = PULSING_STATUSES.has(status);

  return (
    <span
      className={`${VARIANT_CLASSES[variant]} ${isPulsing ? 'animate-pulse' : ''}`}
      role="status"
      aria-label={`Session status: ${label}`}
    >
      {isPulsing && (
        <span className="w-1.5 h-1.5 rounded-full bg-current me-1.5 inline-block" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
