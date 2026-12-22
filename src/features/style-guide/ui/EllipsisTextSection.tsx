import { EllipsisText } from '@/shared/ui/EllipsisText.tsx';

import styles from './StyleGuidePage.module.css';

const EMAILS = [
  { email: 'ada@example.com', name: 'fits' },
  { email: 'ada.lovelace.the.countess@example.com', name: 'cut off' },
] as const;

export function EllipsisTextSection() {
  return (
    <section className={styles.section} aria-labelledby="ellipsis-text">
      <h2 id="ellipsis-text">Text on one line</h2>
      <p className={styles.label}>
        Cut off with an ellipsis when there is no room, and then in full in a
        tooltip on hover.
      </p>
      <ul className={styles.grid}>
        {EMAILS.map(({ email, name }) => (
          <li key={name} className={styles.stack}>
            <EllipsisText text={email} />
            <code className={styles.label}>{name}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
