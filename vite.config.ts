import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    // Baseline: about 5.2 MB minified, mostly Rapier's compat build, which embeds a 3.1 MB WASM as
    // base64, plus Three.js. Set the limit just above that so a further jump still warns. See DECISIONS.
    chunkSizeWarningLimit: 6000,
  },
});
