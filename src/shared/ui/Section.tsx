import { useId, type ReactNode } from 'react';

import styles from './Section.module.css';

type SectionProps = {
  // The section's heading, which also names it.
  title: string;
  children: ReactNode;
};

// A titled part of a page, under the page's own heading.
export function Section({ title, children }: SectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {children}
    </section>
  );
}
