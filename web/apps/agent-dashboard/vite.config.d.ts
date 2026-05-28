/**
 * Vite configuration for the EngageFlow Agent Dashboard.
 *
 * Architecture decisions:
 * - React plugin for Fast Refresh in development
 * - Source maps enabled for production debugging
 * - Chunk splitting strategy separates vendor code (React, React Query, Zustand) from application code
 * - Build target is ES2022 matching the root tsconfig
 * - Vitest environment configured for jsdom and root test setup
 */
declare const _default: import("vite").UserConfig;
export default _default;
