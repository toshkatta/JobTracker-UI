import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render } from 'vitest-browser-react'

import { routeTree } from '@/app/routeTree.gen.ts'

type RenderRouteOptions = {
  url: string
}

// Each test gets its own query cache and router, so no state leaks between
// tests. Retries are off so a failing request fails the test straight away.
export async function renderRoute({ url }: RenderRouteOptions) {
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
