import type { BadgeTone } from './Badge.tsx';
import type { Icon } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import badgeStyles from './Badge.module.css';
import styles from './ToneIcon.module.css';

type ToneIconProps = {
  tone: BadgeTone;
  icon: Icon;
};

// A badge's icon on its own, in the badge's text colour, beside text that
// names it already, such as an option in a filter.
export function ToneIcon({ tone, icon: ShownIcon }: ToneIconProps) {
  return (
    <ShownIcon
      aria-hidden
      className={joinTokens([styles.icon, badgeStyles[tone]])}
    />
  );
}
