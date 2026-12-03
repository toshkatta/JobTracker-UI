import { AppProviders } from './AppProviders.tsx';
import { queryClient } from './queryClient.ts';
import { router } from './router.ts';

export function App() {
  return <AppProviders queryClient={queryClient} router={router} />;
}
