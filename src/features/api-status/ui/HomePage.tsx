import { useQuery } from '@tanstack/react-query';

import { apiCheckQueryOptions } from '../api/apiCheckQueryOptions.ts';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <main className={styles.homePage}>
      <h1>JobTracker</h1>
      <p>Track your job applications in one place.</p>
      <ApiCheckResult />
    </main>
  );
}

function ApiCheckResult() {
  const apiCheck = useQuery(apiCheckQueryOptions);

  if (apiCheck.isPending) {
    return <p>Checking the API…</p>;
  }
  if (apiCheck.isError) {
    return <p>The API didn't answer.</p>;
  }
  if (apiCheck.data.kind === 'signedIn') {
    return <p>The API answered: signed in as {apiCheck.data.email}.</p>;
  }
  return <p>The API answered with status {apiCheck.data.status}.</p>;
}
