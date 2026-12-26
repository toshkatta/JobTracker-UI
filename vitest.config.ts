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

// Lets a browser test emulate the OS asking for reduced motion; `null`
// restores the browser's own. Typed for tests in src/test/browserCommands.ts.
const emulateReducedMotion: BrowserCommand<[motion: 'reduce' | null]> = (
  { page },
  motion,
) => page.emulateMedia({ reducedMotion: motion });

// UTC+2 in winter, the season of the test fixtures.
const BROWSER_TIME_ZONE = 'Europe/Sofia';

// Leaves cores free for other work during a local run. CI has no such limit.
const LOCAL_MAX_WORKERS = 2;

export default defineConfig((configEnv) =>
  mergeConfig(
    viteConfig(configEnv),
    defineConfig({
      test: {
        ...(!process.env.CI && { maxWorkers: LOCAL_MAX_WORKERS }),
        projects: [
          {
            extends: true,
            test: {
              name: 'unit',
              environment: 'node',
              include: [
                'src/**/domain/**/*.test.ts',
                'src/shared/**/*.test.ts',
                'vite.config.test.ts',
              ],
            },
          },
          {
            extends: true,
            // The repo's own lint rules, on code they should pass and flag.
            test: {
              name: 'lint',
              environment: 'node',
              include: ['tools/lint/**/*.test.js'],
            },
          },
          {
            extends: true,
            // Serves MSW's service worker script to the test browser, so it
            // never has to be copied into the app's public folder.
            plugins: [msw({ mode: 'worker-only' })],
            test: {
              // Each parallel session runs in its own Playwright context, so
              // files running at once never share Web Locks or BroadcastChannels.
              name: 'browser',
              setupFiles: ['src/test/setupBrowser.ts'],
              include: ['src/**/*.test.tsx'],
              // A file's first render also loads its route's code, which on a
              // busy machine takes longer than the default second.
              expect: { poll: { timeout: 5000 } },
              browser: {
                enabled: true,
                headless: true,
                // The installed Chrome, here and on GitHub's runner, so local runs
                // and CI test the same browser and neither downloads one.
                provider: playwright({
                  launchOptions: { channel: 'chrome' },
                  // One zone on every machine, so a time on screen is a known
                  // literal; not UTC, so it proves the API's UTC is converted.
                  contextOptions: { timezoneId: BROWSER_TIME_ZONE },
                }),
                instances: [{ browser: 'chromium' }],
                commands: { emulateColorScheme, emulateReducedMotion },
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
