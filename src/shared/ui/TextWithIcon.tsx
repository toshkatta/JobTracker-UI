import { splitLastCharacter } from '../text/splitLastCharacter.ts';
import type { BadgeTone } from './Badge.tsx';
import type { Icon } from './icons.ts';
import { ToneIcon } from './ToneIcon.tsx';
import { Tooltip } from './Tooltip.tsx';

import styles from './TextWithIcon.module.css';

export type TextIcon = {
  tone: BadgeTone;
  icon: Icon;
  // What the icon says: its tooltip, and its name for screen readers.
  label: string;
};

type TextWithIconProps = TextIcon & { text: string };

// For an icon that adds something the text doesn't say.
export function TextWithIcon({ text, tone, icon, label }: TextWithIconProps) {
  const { start, last } = splitLastCharacter(text.trimEnd());

  return (
    <>
      {start}
      {/* Kept with the last character, so it never wraps alone. */}
      <span className={styles.end}>
        {last}
        <Tooltip text={label}>
          <span className={styles.icon}>
            <ToneIcon tone={tone} icon={icon} label={label} />
          </span>
        </Tooltip>
      </span>
    </>
  );
}
