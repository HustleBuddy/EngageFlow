/**
 * Primary CTA button with gradient glow effect.
 *
 * Supports loading state, disabled state, and full keyboard accessibility.
 */

import type { ReactNode, ButtonHTMLAttributes } from 'react';

type GlowButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  readonly children: ReactNode;
  /** Show loading spinner inside the button. */
  readonly loading?: boolean;
  /** Button variant. Default: 'primary'. */
  readonly variant?: 'primary' | 'outline' | 'danger';
  /** Full width mode. Default: false. */
  readonly fullWidth?: boolean;
};

const VARIANT_CLASSES = {
  primary: 'btn-glow',
  outline: 'btn-outline',
  danger: 'btn-danger',
} as const;

export function GlowButton({
  children,
  loading = false,
  variant = 'primary',
  fullWidth = false,
  disabled,
  className = '',
  ...props
}: GlowButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      className={`
        ${VARIANT_CLASSES[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
        relative inline-flex items-center justify-center gap-2
      `.trim()}
      disabled={isDisabled}
      aria-busy={loading}
      {...props}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}
