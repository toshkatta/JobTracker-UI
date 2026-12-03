import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <main>
      <h1>JobTracker</h1>
      <p>Track your job applications in one place.</p>
    </main>
  )
}
