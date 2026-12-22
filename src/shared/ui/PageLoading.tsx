import { useIsInsidePageLayout } from './pageLayoutContext.ts';
import { Spinner } from './Spinner.tsx';

import styles from './PageLoading.module.css';

type PageLoadingProps = {
  // What is loading, announced to screen readers.
  label: string;
};

// Alone it centres on the screen; inside a layout, under the layout's header.
export function PageLoading({ label }: PageLoadingProps) {
  const isInsidePageLayout = useIsInsidePageLayout();

  return (
    <div className={isInsidePageLayout ? styles.content : styles.page}>
      <Spinner size="page" label={label} />
    </div>
  );
}
