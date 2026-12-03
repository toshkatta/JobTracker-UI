import createFetchClient, { type Middleware } from 'openapi-fetch';
import createQueryClient from 'openapi-react-query';

import type { paths } from './schema.d.ts';

export type { Middleware as ApiMiddleware };

// No base URL: the schema's paths already start with `/api`, so requests stay
// same-origin and reach the backend through the dev proxy (ADR 0003).
// Error handling branches on `response.status`, never on whether `error` is
// set: every backend error, 401 included, is problem+json.
export const apiClient = createFetchClient<paths>();

export const apiQuery = createQueryClient(apiClient);

export function registerApiMiddleware(middleware: Middleware) {
  apiClient.use(middleware);
}
