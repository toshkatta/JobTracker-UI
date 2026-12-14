import { Spinner } from './Spinner.tsx';

import styles from './PageLoading.module.css';

type PageLoadingProps = {
  // What is loading, announced to screen readers.
  label: string;
};

export function PageLoading({ label }: PageLoadingProps) {
  return (
    <div className={styles.page}>
      <Spinner size="page" label={label} />
    </div>
  );
}
