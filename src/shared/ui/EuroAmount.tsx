import { Euro } from './icons.ts';
import { VisuallyHidden } from './VisuallyHidden.tsx';

import styles from './EuroAmount.module.css';

type EuroAmountProps = {
  // Already formatted; `undefined` when there is none.
  amount: string | undefined;
  // Shown instead when there is no amount, so it never reads as 0.
  missingText: string;
};

export function EuroAmount({ amount, missingText }: EuroAmountProps) {
  if (amount === undefined) {
    return <span className={styles.missing}>{missingText}</span>;
  }
  return (
    <span className={styles.amount}>
      <Euro aria-hidden className={styles.icon} />
      {/* The icon is decorative, so screen readers get the currency here. */}
      <VisuallyHidden>€</VisuallyHidden>
      <span className={styles.digits}>{amount}</span>
    </span>
  );
}
