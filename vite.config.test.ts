import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import viteConfig from './vite.config.ts';

const SOURCE_DIR = 'src';
const BASE_UI_IMPORT = /from '(@base-ui\/react\/[^']+)'/g;

// Every Base UI entry point the app imports, each once.
function importedBaseUiEntries() {
  const files = readdirSync(SOURCE_DIR, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx') || file.endsWith('.ts'))
    .map((file) => readFileSync(join(SOURCE_DIR, file), 'utf8'));
  const entries = files.flatMap((source) =>
    [...source.matchAll(BASE_UI_IMPORT)].map(([, entry]) => entry),
  );
  return [...new Set(entries)];
}

// One missing is bundled when a page first imports it, and the dev server then
// reloads every open page, failing any test mid-way.
it("lists every Base UI entry point the app imports in Vite's optimizeDeps", () => {
  const config = viteConfig({ mode: 'development', command: 'serve' });
  const entries = importedBaseUiEntries();

  // A scan that finds nothing would pass whatever the list holds.
  expect(entries).not.toHaveLength(0);
  expect(config.optimizeDeps?.include).toEqual(expect.arrayContaining(entries));
});
