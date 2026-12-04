// Captures a page of the running dev server in the light and the dark theme,
// for checking a changed screen in both: `npm run screenshot -- /style-guide`.
// The images go to .screenshots/, which is emptied first; delete it once the
// check is done.
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

import { chromium } from 'playwright';

const DEV_SERVER_URL = 'http://localhost:5173';
const OUTPUT_DIR = resolve('.screenshots');
const THEMES = ['light', 'dark'];

const path = process.argv[2];
if (path === undefined || !path.startsWith('/')) {
  console.error('Usage: npm run screenshot -- <path>, such as /style-guide');
  process.exit(1);
}

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR);

// A fresh context stores no theme, so the page starts in the OS colour scheme
// it is given.
const fileStem = path.replace(/^\/+|\/+$/g, '').replaceAll('/', '-') || 'index';
const browser = await chromium.launch();
try {
  for (const theme of THEMES) {
    const context = await browser.newContext({ colorScheme: theme });
    const page = await context.newPage();
    await page.goto(new URL(path, DEV_SERVER_URL).href, {
      waitUntil: 'networkidle',
    });
    const file = resolve(OUTPUT_DIR, `${fileStem}-${theme}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
    await context.close();
  }
} catch (error) {
  console.error(
    `Could not capture ${path}; is the dev server running at ${DEV_SERVER_URL}?`,
  );
  throw error;
} finally {
  await browser.close();
}
