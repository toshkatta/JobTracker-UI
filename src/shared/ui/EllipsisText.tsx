import { Tooltip } from './Tooltip.tsx';
import { useIsCutOff } from './useIsCutOff.ts';

import styles from './EllipsisText.module.css';

type EllipsisTextProps = {
  text: string;
};

// One line, cut off with an ellipsis when there is no room, and then in full
// in a tooltip on hover.
export function EllipsisText({ text }: EllipsisTextProps) {
  const { ref, isCutOff } = useIsCutOff({ text });

  return (
    <Tooltip text={text} disabled={!isCutOff}>
      <span ref={ref} className={styles.text}>
        {text}
      </span>
    </Tooltip>
  );
}
