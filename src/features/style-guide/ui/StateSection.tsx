import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { ErrorMessage } from '@/shared/ui/ErrorMessage.tsx';
import { Info, Plus } from '@/shared/ui/icons.ts';
import { LoadError } from '@/shared/ui/LoadError.tsx';

import styles from './StyleGuidePage.module.css';

export function StateSection() {
  return (
    <section className={styles.section} aria-labelledby="states">
      <h2 id="states">Empty and error states</h2>
      <h3>Empty state</h3>
      <EmptyState
        icon={Info}
        message="There is nothing here yet."
        action={
          <Button variant="primary" icon={Plus}>
            Add the first one
          </Button>
        }
      />
      <h3>Error message</h3>
      <ErrorMessage>Something failed. Try again.</ErrorMessage>
      <h3>Load error</h3>
      <ul className={styles.stack}>
        <li className={styles.swatch}>
          <LoadError
            message="Couldn't load this section."
            onRetry={() => {}}
            isRetrying={false}
          />
          <code className={styles.label}>idle</code>
        </li>
        <li className={styles.swatch}>
          <LoadError
            message="Couldn't load this section."
            onRetry={() => {}}
            isRetrying
          />
          <code className={styles.label}>retrying</code>
        </li>
      </ul>
    </section>
  );
}
