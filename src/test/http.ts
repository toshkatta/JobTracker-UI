import { createOpenApiHttp } from 'openapi-msw';

import type { paths } from '@/shared/api/schema.d.ts';

// MSW's `http`, typed from the generated schema: a handler whose path, status
// or body drifts from the API contract fails type checking.
export const http = createOpenApiHttp<paths>();
