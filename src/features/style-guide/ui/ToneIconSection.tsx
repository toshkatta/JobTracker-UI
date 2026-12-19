import { Info } from '@/shared/ui/icons.ts';
import { ToneIcon } from '@/shared/ui/ToneIcon.tsx';

import { TONES } from './tones.ts';

import styles from './StyleGuidePage.module.css';

export function ToneIconSection() {
  return (
    <section className={styles.section} aria-labelledby="tone-icons">
      <h2 id="tone-icons">Tone icons</h2>
      <p className={styles.label}>
        A badge's icon alone, beside text that names it, such as a filter's
        option.
      </p>
      <ul className={styles.row}>
        {TONES.map(({ tone, label }) => (
          <li key={tone} className={styles.withIcon}>
            {label}
            <ToneIcon tone={tone} icon={Info} />
          </li>
        ))}
      </ul>
    </section>
  );
}
