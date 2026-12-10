import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Usage: node scripts/genApi.js           regenerates the committed schema
//        node scripts/genApi.js --check   fails when the committed schema
//                                         differs from the backend's document

const DEFAULT_OPENAPI_URL = 'http://localhost:8081/docs';
const SCHEMA_PATH = resolve('src/shared/api/schema.d.ts');
// openapi-typescript drives the TypeScript 5 compiler API, which the
// project's TypeScript 7 no longer ships, so it lives in its own workspace
// with TypeScript 5 beside it, locked in the same package-lock.json.
const GENERATOR_WORKSPACE = 'tools/gen-api';
// Optional overrides, as Vite reads them: .env.local wins over .env, and a
// variable already set in the environment wins over both. Loaded here only
// when present, because Node's --env-file-if-exists prints a note for each
// missing file.
const ENV_FILES = ['.env.local', '.env'];

for (const file of ENV_FILES) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const openApiUrl = process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL;
const check = process.argv.includes('--check');

function generate(outputPath) {
  const result = spawnSync(
    'npm',
    [
      'exec',
      `--workspace=${GENERATOR_WORKSPACE}`,
      '--',
      'openapi-typescript',
      openApiUrl,
      '--output',
      outputPath,
    ],
    { stdio: check ? ['inherit', 'ignore', 'inherit'] : 'inherit' },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!check) {
  generate(SCHEMA_PATH);
  process.exit(0);
}

const scratchDir = mkdtempSync(join(tmpdir(), 'gen-api-'));
try {
  const freshPath = join(scratchDir, 'schema.d.ts');
  generate(freshPath);
  if (readFileSync(freshPath, 'utf8') !== readFileSync(SCHEMA_PATH, 'utf8')) {
    console.error(
      `src/shared/api/schema.d.ts is behind the backend's OpenAPI document at ${openApiUrl}. ` +
        'Run npm run gen:api, then npm run check to find the code and test fakes that no longer match.',
    );
    process.exitCode = 1;
  }
} finally {
  rmSync(scratchDir, { recursive: true, force: true });
}
