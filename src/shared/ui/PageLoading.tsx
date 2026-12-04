import styles from './PageLoading.module.css';
import { Spinner } from './Spinner.tsx';

type PageLoadingProps = {
  // What is loading, announced to screen readers.
  label?: string;
};

// The page spinner, centred on an otherwise empty page, for a page that can't
// show anything until it has loaded.
export function PageLoading({ label }: PageLoadingProps) {
  return (
    <div className={styles.page}>
      <Spinner size="page" label={label} />
    </div>
  );
}
