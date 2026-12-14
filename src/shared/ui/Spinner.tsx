import { useEffect, useState } from 'react';

import { LoaderCircle } from './icons.ts';

import styles from './Spinner.module.css';

// Long enough that a fast response never flashes the spinner.
export const SPINNER_DELAY_MS = 300;

type SpinnerProps = {
  // Small and medium match the icon sizes, so a spinner can stand in for an
  // icon in a button.
  size?: 'small' | 'medium' | 'page';
  // What is loading, announced to screen readers.
  label?: string;
  // Appear only after SPINNER_DELAY_MS.
  isDelayed?: boolean;
};

export function Spinner({
  size = 'small',
  label = 'Loading',
  isDelayed = false,
}: SpinnerProps) {
  const hasDelayPassed = useHasDelayPassed({ isDelayed });

  if (!hasDelayPassed) {
    return null;
  }
  return (
    <output aria-label={label} className={styles[size]}>
      <LoaderCircle aria-hidden className={styles.icon} />
    </output>
  );
}

function useHasDelayPassed({ isDelayed }: { isDelayed: boolean }) {
  const [hasDelayPassed, setHasDelayPassed] = useState(!isDelayed);

  useEffect(() => {
    if (!isDelayed) {
      return;
    }
    const timeout = setTimeout(() => {
      setHasDelayPassed(true);
    }, SPINNER_DELAY_MS);
    return () => {
      clearTimeout(timeout);
    };
  }, [isDelayed]);

  return hasDelayPassed;
}
