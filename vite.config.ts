import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const DEFAULT_API_PROXY_TARGET = 'http://localhost:8081';

// Where the dev server proxies /api: API_PROXY_TARGET from the environment or
// a .env file. An empty prefix reads variables without the VITE_ prefix too;
// they stay in this config and never reach the client bundle.
export function resolveApiProxyTarget({ mode }: { mode: string }) {
  const env = loadEnv(mode, process.cwd(), '');
  return env.API_PROXY_TARGET || DEFAULT_API_PROXY_TARGET;
}

export default defineConfig(({ mode }) => ({
  server: {
    // Same-origin API (ADR 0003). Cookie paths and domains are left as the
    // backend sets them.
    proxy: {
      '/api': resolveApiProxyTarget({ mode }),
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    // The router plugin must come before the React plugin.
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      generatedRouteTree: './src/app/routeTree.gen.ts',
      // Route tests sit next to their routes and are not routes themselves.
      routeFileIgnorePattern: '\\.test\\.tsx?$',
    }),
    react(),
  ],
}));
