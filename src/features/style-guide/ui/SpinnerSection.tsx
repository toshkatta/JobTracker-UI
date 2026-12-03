import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Spinner } from '@/shared/ui/Spinner.tsx';

import styles from './StyleGuidePage.module.css';

export function SpinnerSection() {
  return (
    <section className={styles.section} aria-labelledby="spinner">
      <h2 id="spinner">Spinner</h2>
      <ul className={styles.row}>
        <li className={styles.swatch}>
          <Spinner />
          <code className={styles.label}>small</code>
        </li>
        <li className={styles.swatch}>
          <Spinner size="page" label="Loading page" />
          <code className={styles.label}>page</code>
        </li>
      </ul>
      <DelayedSpinnerDemo />
    </section>
  );
}

function DelayedSpinnerDemo() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="delayed-spinner">
      <h3 id="delayed-spinner">Delayed spinner</h3>
      <div className={styles.row}>
        <Button
          onClick={() => {
            setIsLoading(!isLoading);
          }}
        >
          {isLoading ? 'Stop loading' : 'Start loading'}
        </Button>
        {isLoading && <Spinner size="page" label="Loading results" isDelayed />}
      </div>
    </section>
  );
}
