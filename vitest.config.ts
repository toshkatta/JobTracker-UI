import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

export default defineConfig((configEnv) =>
  mergeConfig(
    viteConfig(configEnv),
    defineConfig({
      test: {
        projects: [
          {
            extends: true,
            test: {
              name: 'unit',
              environment: 'node',
              include: ['src/**/domain/**/*.test.ts'],
            },
          },
          {
            extends: true,
            // Serves MSW's service worker script to the test browser, so it
            // never has to be copied into the app's public folder.
            plugins: [msw({ mode: 'worker-only' })],
            test: {
              name: 'browser',
              setupFiles: ['src/test/setupBrowser.ts'],
              include: ['src/**/*.test.tsx'],
              browser: {
                enabled: true,
                headless: true,
                provider: playwright(),
                instances: [{ browser: 'chromium' }],
              },
            },
          },
        ],
      },
    }),
  ),
);
