/**
 * Vite configuration for the EngageFlow Customer Widget.
 *
 * Architecture decisions:
 * - React plugin for Fast Refresh in development
 * - Source maps enabled for production debugging (connected to error tracking)
 * - Chunk splitting strategy separates vendor code from application code
 * - Build target is ES2022 matching the root tsconfig
 * - Vitest environment configured for jsdom and root test setup
 */
declare const _default: import("vite").UserConfig;
export default _default;
