import { Badge, type BadgeTone } from '@/shared/ui/Badge.tsx';
import { Info } from '@/shared/ui/icons.ts';

import styles from './StyleGuidePage.module.css';

// Tones only: the tone and icon each Status gets is the job-applications
// domain's mapping (ADR 0001), so every badge here has the same generic icon.
const TONES = [
  { tone: 'blue', label: 'Blue' },
  { tone: 'violet', label: 'Violet' },
  { tone: 'orange', label: 'Orange' },
  { tone: 'olive', label: 'Olive' },
  { tone: 'red', label: 'Red' },
  { tone: 'neutral', label: 'Neutral' },
] as const satisfies readonly { tone: BadgeTone; label: string }[];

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
    </section>
  );
}
