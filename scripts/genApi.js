import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const DEFAULT_OPENAPI_URL = 'http://localhost:8081/docs';
const SCHEMA_PATH = resolve('src/shared/api/schema.d.ts');
// openapi-typescript drives the TypeScript 5 compiler API, which the
// project's TypeScript 7 no longer ships, so it lives in its own workspace
// with TypeScript 5 beside it, locked in the same package-lock.json.
const GENERATOR_WORKSPACE = 'tools/gen-api';

const openApiUrl = process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL;

const result = spawnSync(
  'npm',
  [
    'exec',
    `--workspace=${GENERATOR_WORKSPACE}`,
    '--',
    'openapi-typescript',
    openApiUrl,
    '--output',
    SCHEMA_PATH,
  ],
  { stdio: 'inherit' },
);

process.exit(result.status ?? 1);
