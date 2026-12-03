import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';

import styles from './StyleGuidePage.module.css';

export function ThemeSection() {
  return (
    <section className={styles.section} aria-labelledby="theme">
      <h2 id="theme">Theme</h2>
      <div className={styles.themeRow}>
        <ThemeToggle />
        <p className={styles.intro}>
          Switch themes to check every block below in both.
        </p>
      </div>
    </section>
  );
}
