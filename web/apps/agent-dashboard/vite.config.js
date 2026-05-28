/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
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
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    build: {
        target: 'es2022',
        outDir: 'dist',
        sourcemap: true,
        rollupOptions: {
            output: {
                manualChunks: {
                    'react-vendor': ['react', 'react-dom'],
                    'query-vendor': ['@tanstack/react-query'],
                    'state-vendor': ['zustand'],
                },
            },
        },
    },
    server: {
        port: 3002,
        proxy: {
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/ws': {
                target: 'ws://localhost:8080',
                ws: true,
            },
        },
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: './src/test/setup.ts',
    },
});
