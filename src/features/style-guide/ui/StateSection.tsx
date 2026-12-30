import { Button } from '@/shared/ui/Button.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { ErrorMessage } from '@/shared/ui/ErrorMessage.tsx';
import { Info, Plus } from '@/shared/ui/icons.ts';
import { LoadError } from '@/shared/ui/LoadError.tsx';
import { Section } from '@/shared/ui/Section.tsx';
import { SectionLoading } from '@/shared/ui/SectionLoading.tsx';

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
      <h3>Empty state that says what its action is good for</h3>
      <EmptyState
        icon={Info}
        message="There is nothing here yet."
        hint="Add each one to keep track of it."
        action={
          <Button variant="primary" icon={Plus}>
            Add the first one
          </Button>
        }
      />
      <h3>Empty state with its action beside it on the page</h3>
      <EmptyState icon={Info} message="There is nothing here yet." />
      <h3>Titled section, loading</h3>
      <p className={styles.label}>
        The spinner appears after about 300 ms, in room kept for it.
      </p>
      <Section title="A section">
        <SectionLoading label="Loading the section" />
      </Section>
      <h3>Titled section with an action</h3>
      <Section
        title="A section with an action"
        action={<Button icon={Plus}>New thing</Button>}
      >
        <p>Its heading is on one line with the action.</p>
      </Section>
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
