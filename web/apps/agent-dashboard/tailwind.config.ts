import type { Config } from 'tailwindcss';
import { engageflowPreset } from 'design-system';

/**
 * Tailwind CSS configuration for the Agent Dashboard.
 *
 * Extends the EngageFlow design system preset with app-specific
 * content paths. The preset provides all platform colors, typography,
 * animations, and spacing values.
 */
const config: Config = {
  presets: [engageflowPreset as Config],
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
