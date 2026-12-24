import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * "code" layers hold HTML written by agents, or found in a scene made by someone else, and the page they are
 * drawn on can command the bridge. Only the scripts of the studio may run: no inline ones, no event handlers.
 * In the built page and not in a header, so that the static version is covered too. Vite needs inline
 * scripts during development.
 */
const contentPolicy = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: "script-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'" },
    },
  ],
};

export default defineConfig({
  plugins: [react(), contentPolicy],
  base: './',
  server: {
    port: 5173,
    strictPort: true, // the bridge accepts only this port in development
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3847',
        changeOrigin: true,
      },
    },
  },
  preview: { port: 5173, strictPort: true },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three'],
          'react-vendor': ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
