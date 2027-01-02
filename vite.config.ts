import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const packageJson: unknown = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8'),
);
const version =
  typeof packageJson === 'object' &&
  packageJson !== null &&
  'version' in packageJson &&
  typeof packageJson.version === 'string'
    ? packageJson.version
    : '0.0.0';

/** The version on screen comes from package.json, the same number CHANGELOG.md is checked against. */
function appVersionPlugin(): Plugin {
  return {
    name: 'app-version',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        return html.replace('%APP_VERSION%', context.server ? `v${version} (dev)` : `v${version}`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), appVersionPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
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
