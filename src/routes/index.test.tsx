import { expect, it } from 'vitest'
import { renderRoute } from '../test/renderRoute.tsx'

it('shows the app name and what it is for on the home page', async () => {
  const screen = await renderRoute({ url: '/' })

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'JobTracker' }))
    .toBeVisible()
  await expect
    .element(screen.getByText('Track your job applications in one place.'))
    .toBeVisible()
})
