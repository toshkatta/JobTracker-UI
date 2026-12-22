import { Badge } from '@/shared/ui/Badge.tsx';
import { Info } from '@/shared/ui/icons.ts';

import { AppearingDemo } from './AppearingDemo.tsx';
import { TONES } from './tones.ts';

import styles from './StyleGuidePage.module.css';

export function BadgeSection() {
  return (
    <section className={styles.section} aria-labelledby="badges">
      <h2 id="badges">Badges</h2>
      <ul className={styles.row}>
        {TONES.map(({ tone, label }) => (
          <li key={tone}>
            <Badge tone={tone} icon={Info} label={label} />
          </li>
        ))}
      </ul>
      <AppearingDemo />
    </section>
  );
}
