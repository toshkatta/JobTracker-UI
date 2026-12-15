import type { Icon } from './icons.ts';

import styles from './Badge.module.css';

export type BadgeTone =
  'blue' | 'violet' | 'orange' | 'olive' | 'red' | 'neutral';

type BadgeProps = {
  tone: BadgeTone;
  icon?: Icon;
  // Always shown as text, so the tone is never the only signal.
  label: string;
};

export function Badge({ tone, icon: LeadingIcon, label }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {LeadingIcon && <LeadingIcon aria-hidden className={styles.icon} />}
      {label}
    </span>
  );
}
