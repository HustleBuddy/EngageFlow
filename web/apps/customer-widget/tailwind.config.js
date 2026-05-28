import { engageflowPreset } from 'design-system';
/**
 * Tailwind CSS configuration for the Customer Widget.
 *
 * Extends the EngageFlow design system preset with app-specific
 * content paths. The preset provides all platform colors, typography,
 * animations, and spacing values.
 */
var config = {
    presets: [engageflowPreset],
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
