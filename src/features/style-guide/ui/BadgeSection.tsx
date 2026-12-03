import { Badge, type BadgeTone } from '@/shared/ui/Badge.tsx';
import {
  CircleCheck,
  CircleX,
  Clock,
  Gift,
  MessageCircle,
  Undo2,
  type Icon,
} from '@/shared/ui/icons.ts';

import styles from './StyleGuidePage.module.css';

// Each tone with the icon the job-applications domain pairs it with.
const BADGES = [
  { tone: 'blue', icon: Clock, label: 'Blue' },
  { tone: 'violet', icon: MessageCircle, label: 'Violet' },
  { tone: 'orange', icon: Gift, label: 'Orange' },
  { tone: 'olive', icon: CircleCheck, label: 'Olive' },
  { tone: 'red', icon: CircleX, label: 'Red' },
  { tone: 'neutral', icon: Undo2, label: 'Neutral' },
] as const satisfies readonly { tone: BadgeTone; icon: Icon; label: string }[];

export function BadgeSection() {
  return (
    <section className={styles.section} aria-labelledby="badges">
      <h2 id="badges">Badges</h2>
      <ul className={styles.row}>
        {BADGES.map(({ tone, icon, label }) => (
          <li key={tone}>
            <Badge tone={tone} icon={icon} label={label} />
          </li>
        ))}
      </ul>
    </section>
  );
}
