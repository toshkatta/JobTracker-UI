import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig, mergeConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';

import viteConfig from './vite.config.ts';

// Lets a browser test emulate the OS colour scheme; `null` restores the
// browser's own. Typed for tests in src/test/browserCommands.ts.
const emulateColorScheme: BrowserCommand<[scheme: 'light' | 'dark' | null]> = (
  { page },
  scheme,
) => page.emulateMedia({ colorScheme: scheme });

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
              include: [
                'src/**/domain/**/*.test.ts',
                'src/shared/**/*.test.ts',
              ],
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
              // Test files run in pages of one origin, which share Web Locks
              // and BroadcastChannels as the app's tabs do: side by side, each
              // file's app would take the others' refresh lock and adopt their
              // tokens.
              fileParallelism: false,
              browser: {
                enabled: true,
                headless: true,
                // CI sets TEST_BROWSER_CHANNEL to `chrome`, the Chrome already on
                // GitHub's runner, so it installs no browser. Unset, Playwright
                // uses its own Chromium.
                provider: playwright({
                  launchOptions: { channel: process.env.TEST_BROWSER_CHANNEL },
                }),
                instances: [{ browser: 'chromium' }],
                commands: { emulateColorScheme },
                // The page's full HTML, printed by default under the ARIA tree,
                // made a failing test's output about four times longer without
                // helping: tests query by role, so the ARIA tree is enough.
                locators: { errorFormat: 'aria' },
              },
            },
          },
        ],
      },
    }),
  ),
);
