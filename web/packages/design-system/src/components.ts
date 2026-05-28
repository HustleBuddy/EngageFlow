/**
 * Reusable CSS component style definitions.
 *
 * These are exported as JS objects for inline styling in backward-compatible
 * components. New components should prefer Tailwind utility classes that
 * reference the same design tokens via the preset.
 */

import { colors, animations, borderRadius, shadows } from './tokens';

/** Glassmorphic card styles */
export const GlassStyles = {
  card: {
    background: colors.card,
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: `1px solid ${colors.cardBorder}`,
    borderRadius: borderRadius.xl,
    boxShadow: shadows.lg,
  },
  cardHover: {
    background: colors.cardActive,
    border: `1px solid ${colors.cardBorderActive}`,
    boxShadow: shadows.xl,
  },
  glowButton: {
    padding: '12px 24px',
    background: `linear-gradient(135deg, ${colors.primary}, hsl(280, 80%, 60%))`,
    color: colors.primaryForeground,
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    fontWeight: '600',
    transition: animations.transitionSmooth,
    boxShadow: shadows.glow,
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: borderRadius.md,
    border: `1px solid ${colors.inputBorder}`,
    backgroundColor: colors.input,
    color: colors.primaryForeground,
    boxSizing: 'border-box' as const,
    transition: animations.transitionFast,
    outline: 'none',
    fontSize: '0.95rem',
  },
} as const;
