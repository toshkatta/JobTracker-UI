import { Spinner } from './Spinner.tsx';

import styles from './SectionLoading.module.css';

type SectionLoadingProps = {
  // What is loading, announced to screen readers.
  label: string;
};

// In place of a section's content on its first load, once it takes a moment.
export function SectionLoading({ label }: SectionLoadingProps) {
  return (
    <div className={styles.loading}>
      <Spinner size="page" label={label} isDelayed />
    </div>
  );
}
