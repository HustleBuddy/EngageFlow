/**
 * Glassmorphic card container component.
 *
 * Provides the frosted glass aesthetic used throughout the widget
 * with consistent border radius, blur, and shadow.
 */

import type { ReactNode } from 'react';

type GlassCardProps = {
  readonly children: ReactNode;
  /** Additional CSS classes. */
  readonly className?: string;
  /** Maximum width constraint. Default: '420px'. */
  readonly maxWidth?: string;
  /** Whether the card has hover effects. Default: false. */
  readonly interactive?: boolean;
};

export function GlassCard({
  children,
  className = '',
  maxWidth = '420px',
  interactive = false,
}: GlassCardProps) {
  const baseClasses = interactive ? 'glass-card-hover' : 'glass-card';

  return (
    <div
      className={`${baseClasses} p-8 w-full ${className}`}
      style={{ maxWidth }}
    >
      {children}
    </div>
  );
}
