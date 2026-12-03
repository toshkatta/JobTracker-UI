import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';

import styles from './StyleGuidePage.module.css';

export function LoadingButtonDemo() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="loading-button">
      <h3 id="loading-button">Loading button</h3>
      <div className={styles.row}>
        <Button variant="primary" loading={isLoading}>
          Save changes
        </Button>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={isLoading}
            onChange={(event) => {
              setIsLoading(event.target.checked);
            }}
          />
          Loading
        </label>
      </div>
    </section>
  );
}
