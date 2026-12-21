import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

import { themeScript } from './src/shared/theme/themeScript.ts';

const DEFAULT_API_PROXY_TARGET = 'http://localhost:8081';

// The end-to-end tests' own dev server: it never watches the files, so an edit
// during a run can't reload a page mid-test.
export const E2E_MODE = 'e2e';

// Where the dev server proxies /api: API_PROXY_TARGET from the environment or
// a .env file. An empty prefix reads variables without the VITE_ prefix too;
// they stay in this config and never reach the client bundle.
export function resolveApiProxyTarget({ mode }: { mode: string }) {
  const env = loadEnv(mode, process.cwd(), '');
  return env.API_PROXY_TARGET || DEFAULT_API_PROXY_TARGET;
}

// Puts the theme script first in <head>, so data-theme is set before the
// first paint.
function themeScriptPlugin(): Plugin {
  return {
    name: 'theme-script',
    transformIndexHtml: () => [
      { tag: 'script', children: themeScript, injectTo: 'head-prepend' },
    ],
  };
}

export default defineConfig(({ mode }) => ({
  server: {
    ...(mode === E2E_MODE && { watch: null, hmr: false }),
    // Same-origin API (ADR 0003). Cookie paths and domains are left as the
    // backend sets them.
    proxy: {
      '/api': resolveApiProxyTarget({ mode }),
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  // Dependencies Vite would otherwise find only when a page first imports
  // them: bundling one then reloads the page, which fails the first browser
  // test run after it is added. List each entry point a component imports;
  // a unit test checks Base UI's.
  optimizeDeps: {
    include: [
      '@base-ui/react/popover',
      '@base-ui/react/select',
      '@base-ui/react/tooltip',
      'react-datepicker',
    ],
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
    themeScriptPlugin(),
  ],
}));
