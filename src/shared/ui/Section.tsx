import { useId, type ReactNode, type RefObject } from 'react';

import styles from './Section.module.css';

type SectionProps = {
  // The section's heading, which also names it.
  title: string;
  // Lets code move focus to the heading, which Tab still passes by.
  headingRef?: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
};

// A titled part of a page, under the page's own heading.
export function Section({ title, headingRef, children }: SectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h2
        ref={headingRef}
        id={titleId}
        className={styles.title}
        tabIndex={headingRef === undefined ? undefined : -1}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
