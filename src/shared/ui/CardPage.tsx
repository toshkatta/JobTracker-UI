import type { ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';
import styles from './CardPage.module.css';

type CardPageProps = {
  title: string;
  // One line under the title.
  description: ReactNode;
  // Controls in the page's top-right corner, such as the theme toggle.
  corner?: ReactNode;
  children: ReactNode;
};

// A page that is one centred card on the page background, headed by the app
// mark, a title and a line of description.
export function CardPage({
  title,
  description,
  corner,
  children,
}: CardPageProps) {
  return (
    <div className={styles.page}>
      {corner !== undefined && <div className={styles.corner}>{corner}</div>}
      <main className={styles.card}>
        <div className={styles.heading}>
          <AppMark />
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
