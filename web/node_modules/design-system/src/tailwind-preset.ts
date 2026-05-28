/**
 * Tailwind CSS Preset for the EngageFlow design system.
 *
 * Maps design tokens into a Tailwind theme preset so that utility classes
 * like `bg-primary`, `text-muted`, `rounded-xl`, etc. resolve to the
 * platform's design values.
 *
 * Usage in app tailwind.config.ts:
 * ```ts
 * import { engageflowPreset } from 'design-system';
 *
 * export default {
 *   presets: [engageflowPreset],
 *   content: ['./src/**\/*.{ts,tsx}'],
 * };
 * ```
 */

import type { Config } from 'tailwindcss';

export const engageflowPreset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        background: 'hsl(222.2, 84%, 4.9%)',
        surface: 'hsl(222.2, 47%, 8%)',
        card: {
          DEFAULT: 'rgba(30, 41, 59, 0.4)',
          active: 'rgba(30, 41, 59, 0.6)',
          border: 'rgba(255, 255, 255, 0.08)',
          'border-active': 'rgba(255, 255, 255, 0.15)',
        },
        primary: {
          DEFAULT: 'hsl(263.4, 70%, 50.4%)',
          hover: 'hsl(263.4, 70%, 58%)',
          foreground: 'hsl(210, 20%, 98%)',
        },
        muted: {
          DEFAULT: 'hsl(215.4, 16.3%, 56.9%)',
          foreground: 'hsl(215.4, 16.3%, 42%)',
        },
        success: 'hsl(142.1, 70.6%, 45.3%)',
        warning: 'hsl(47.9, 95.8%, 53.1%)',
        destructive: 'hsl(0, 84.2%, 60.2%)',
        info: 'hsl(217.2, 91.2%, 59.8%)',
        input: {
          DEFAULT: 'rgba(0, 0, 0, 0.2)',
          border: 'rgba(255, 255, 255, 0.1)',
        },
        ring: 'hsl(263.4, 70%, 50.4%)',
      },
      fontFamily: {
        sans: ["'Outfit'", "'Inter'", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ["'JetBrains Mono'", "'Fira Code'", 'monospace'],
      },
      fontSize: {
        xs: '0.75rem',
        sm: '0.8rem',
        base: '0.95rem',
        lg: '1.1rem',
        xl: '1.25rem',
        '2xl': '1.75rem',
        '3xl': '2.5rem',
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '24px',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glow: '0 0 15px hsl(263.4, 70%, 50.4%, 0.33)',
        'glow-strong': '0 0 25px hsl(263.4, 70%, 50.4%, 0.5)',
      },
      backdropBlur: {
        glass: '12px',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out',
        'fade-in-up': 'fade-in-up 0.4s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        spin: 'spin 1s linear infinite',
        pulse: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 2s linear infinite',
        'pulse-ring': 'pulse-ring 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
};
