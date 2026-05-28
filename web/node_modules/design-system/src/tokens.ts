/**
 * EngageFlow Design Tokens
 *
 * Single source of truth for all visual design values across the platform.
 * These tokens are consumed by:
 * - Tailwind CSS preset (tailwind-preset.ts) for utility class generation
 * - React components via direct import for inline styles (backward compatibility)
 *
 * Color palette uses HSL values for consistency. The dark theme is the default
 * for the EngageFlow platform.
 */

export const colors = {
  /** Deep dark space — primary background */
  background: 'hsl(222.2, 84%, 4.9%)',
  /** Slightly lighter surface */
  surface: 'hsl(222.2, 47%, 8%)',
  /** Glassmorphic card background */
  card: 'rgba(30, 41, 59, 0.4)',
  /** Card with higher opacity for active states */
  cardActive: 'rgba(30, 41, 59, 0.6)',
  /** Subtle micro-shimmer border */
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  /** Active border (hover, focus) */
  cardBorderActive: 'rgba(255, 255, 255, 0.15)',
  /** Active Glowing Violet — primary brand color */
  primary: 'hsl(263.4, 70%, 50.4%)',
  /** Lighter primary for hover */
  primaryHover: 'hsl(263.4, 70%, 58%)',
  /** Primary foreground (text on primary background) */
  primaryForeground: 'hsl(210, 20%, 98%)',
  /** Muted text — secondary content */
  muted: 'hsl(215.4, 16.3%, 56.9%)',
  /** Even more muted for tertiary content */
  mutedForeground: 'hsl(215.4, 16.3%, 42%)',
  /** Glowing Emerald — success states */
  success: 'hsl(142.1, 70.6%, 45.3%)',
  /** Amber — warning states */
  warning: 'hsl(47.9, 95.8%, 53.1%)',
  /** Vibrant Ruby — destructive/error states */
  destructive: 'hsl(0, 84.2%, 60.2%)',
  /** Info blue */
  info: 'hsl(217.2, 91.2%, 59.8%)',
  /** Input background */
  input: 'rgba(0, 0, 0, 0.2)',
  /** Input border */
  inputBorder: 'rgba(255, 255, 255, 0.1)',
  /** Focus ring */
  ring: 'hsl(263.4, 70%, 50.4%)',
} as const;

export const typography = {
  fontFamily: "'Outfit', 'Inter', system-ui, -apple-system, sans-serif",
  fontFamilyMono: "'JetBrains Mono', 'Fira Code', monospace",
  sizes: {
    xs: '0.75rem',
    sm: '0.8rem',
    caption: '0.8rem',
    body: '0.95rem',
    subtitle: '1.1rem',
    title: '1.75rem',
    display: '2.5rem',
  },
  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeights: {
    tight: '1.25',
    normal: '1.5',
    relaxed: '1.75',
  },
} as const;

export const spacing = {
  px: '1px',
  0: '0',
  0.5: '0.125rem',
  1: '0.25rem',
  1.5: '0.375rem',
  2: '0.5rem',
  2.5: '0.625rem',
  3: '0.75rem',
  3.5: '0.875rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
} as const;

export const borderRadius = {
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '24px',
  full: '9999px',
} as const;

export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  lg: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
  glow: `0 0 15px hsl(263.4, 70%, 50.4%, 0.33)`,
  glowStrong: `0 0 25px hsl(263.4, 70%, 50.4%, 0.5)`,
} as const;

export const animations = {
  transitionSmooth: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionFast: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
  pulseSlow: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
} as const;

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

export const zIndex = {
  dropdown: '50',
  overlay: '100',
  modal: '200',
  toast: '300',
} as const;

/**
 * Aggregated design tokens object for backward compatibility.
 * New code should prefer importing individual token groups.
 */
export const DesignTokens = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  animations,
  breakpoints,
  zIndex,
} as const;
