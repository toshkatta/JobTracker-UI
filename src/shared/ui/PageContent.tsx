import type { ReactNode } from 'react';

import styles from './PageContent.module.css';

type PageContentProps = {
  children: ReactNode;
};

// The page's main region, centred at the content width under the header.
export function PageContent({ children }: PageContentProps) {
  return <main className={styles.content}>{children}</main>;
}
