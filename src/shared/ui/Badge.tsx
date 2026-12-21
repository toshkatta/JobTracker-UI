import type { ReactNode } from 'react';

import type { Icon } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import styles from './Badge.module.css';

export type BadgeTone =
  'blue' | 'violet' | 'orange' | 'olive' | 'red' | 'neutral' | 'accent';

type BadgeProps = {
  tone: BadgeTone;
  icon?: Icon;
  // Always shown as text, so the tone is never the only signal.
  label: string;
  // Something to press at the badge's end, such as a button that removes it.
  action?: ReactNode;
};

export function Badge({ tone, icon: LeadingIcon, label, action }: BadgeProps) {
  return (
    <span
      className={joinTokens([
        styles.badge,
        styles[tone],
        action !== undefined && styles.withAction,
      ])}
    >
      {LeadingIcon && <LeadingIcon aria-hidden className={styles.icon} />}
      {label}
      {action}
    </span>
  );
}
