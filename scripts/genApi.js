import { spawnSync } from 'node:child_process'

const DEFAULT_OPENAPI_URL = 'http://localhost:8081/docs'
const SCHEMA_PATH = 'src/shared/api/schema.d.ts'

const openApiUrl = process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL

// openapi-typescript drives the TypeScript 5 compiler API, which the
// project's TypeScript 7 no longer ships, so it runs from npx with its own
// pinned TypeScript instead of being a dev dependency.
const result = spawnSync(
  'npx',
  [
    '--yes',
    '--package=typescript@5.9.3',
    '--package=openapi-typescript@7.13.0',
    'openapi-typescript',
    openApiUrl,
    '--output',
    SCHEMA_PATH,
  ],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
