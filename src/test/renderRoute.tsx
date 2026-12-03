import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import type { RequestHandler } from 'msw'
import { render } from 'vitest-browser-react'

import { routeTree } from '@/app/routeTree.gen.ts'

import { worker } from './worker.ts'

type RenderRouteOptions = {
  url: string
  // MSW handlers for the requests the route makes, built with `http` from
  // `./http.ts`. They are reset after each test.
  handlers?: RequestHandler[]
}

// Each test gets its own query cache and router, so no state leaks between
// tests. Retries are off so a failing request fails the test straight away.
export async function renderRoute({ url, handlers = [] }: RenderRouteOptions) {
  worker.use(...handlers)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  await router.load()

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}
