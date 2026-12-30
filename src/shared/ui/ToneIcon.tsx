import type { BadgeTone } from './Badge.tsx';
import type { Icon } from './icons.ts';
import { joinTokens } from './joinTokens.ts';

import badgeStyles from './Badge.module.css';
import styles from './ToneIcon.module.css';

type ToneIconProps = {
  tone: BadgeTone;
  icon: Icon;
  // What the icon means, when the text beside it doesn't say. Without it, the
  // icon is hidden from screen readers.
  label?: string;
};

// A badge's icon on its own, in the badge's text colour, such as beside an
// option in a filter.
export function ToneIcon({ tone, icon: ShownIcon, label }: ToneIconProps) {
  return (
    <ShownIcon
      {...(label === undefined
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': label })}
      className={joinTokens([styles.icon, badgeStyles[tone]])}
    />
  );
}
