import { Button } from './Button.tsx';
import { X } from './icons.ts';

import styles from './AppliedFilters.module.css';

export type AppliedFilter = {
  // What is filtered, as its control is labelled.
  name: string;
  value: string;
};

type AppliedFiltersProps = {
  filters: readonly AppliedFilter[];
  onClear: () => void;
};

// A line under the controls naming each filter in force, so choosing one adds
// a line rather than moving the controls.
export function AppliedFilters({ filters, onClear }: AppliedFiltersProps) {
  return (
    <section aria-label="Applied filters" className={styles.line}>
      <ul className={styles.filters}>
        {filters.map(({ name, value }) => (
          <li key={name} className={styles.filter}>
            {name}: <span className={styles.value}>{value}</span>
          </li>
        ))}
      </ul>
      <Button variant="ghost" icon={X} onClick={onClear}>
        Clear filters
      </Button>
    </section>
  );
}
