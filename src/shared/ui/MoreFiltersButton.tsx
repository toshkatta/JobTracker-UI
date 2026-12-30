import type { Ref } from 'react';

import { Button } from './Button.tsx';
import { SlidersHorizontal } from './icons.ts';
import { VisuallyHidden } from './VisuallyHidden.tsx';

import styles from './MoreFiltersButton.module.css';

type MoreFiltersButtonProps = {
  // How many of the filters behind the button are set.
  count: number;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
};

// Ends the filters in a toolbar, before the controls that sort.
export function MoreFiltersButton({
  count,
  onClick,
  ref,
}: MoreFiltersButtonProps) {
  return (
    <Button
      ref={ref}
      icon={SlidersHorizontal}
      isFieldHeight
      className={styles.button}
      onClick={onClick}
    >
      <span className={styles.label}>
        <span
          aria-hidden
          className={styles.countRoom}
          data-text="More filters · 0"
        />
        {count === 0 ? (
          <span>More filters</span>
        ) : (
          <>
            <span aria-hidden>More filters · {count}</span>
            <VisuallyHidden>More filters, {count} set</VisuallyHidden>
          </>
        )}
      </span>
    </Button>
  );
}
