import type { Ref } from 'react';

import { Button } from './Button.tsx';
import { SlidersHorizontal } from './icons.ts';
import { VisuallyHidden } from './VisuallyHidden.tsx';

type MoreFiltersButtonProps = {
  // How many of the filters behind the button are set.
  count: number;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
};

// Ends a toolbar, after its control groups.
export function MoreFiltersButton({
  count,
  onClick,
  ref,
}: MoreFiltersButtonProps) {
  return (
    <Button ref={ref} icon={SlidersHorizontal} onClick={onClick}>
      {count === 0 ? (
        'More filters'
      ) : (
        <>
          <span aria-hidden>More filters · {count}</span>
          <VisuallyHidden>More filters, {count} set</VisuallyHidden>
        </>
      )}
    </Button>
  );
}
