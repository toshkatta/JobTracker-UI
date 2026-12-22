import type { ReactNode } from 'react';

import { Card } from './Card.tsx';

import styles from './TextCard.module.css';

type TextCardProps = {
  // A muted line above the text, such as when it was written.
  caption: ReactNode;
  // Sits at the end of the top row, such as a badge.
  corner?: ReactNode;
  // Icon-only buttons, after the corner's content.
  actions?: ReactNode;
  // Plain text, shown with its line breaks and spaces.
  text: string;
};

export function TextCard({ caption, corner, actions, text }: TextCardProps) {
  return (
    <Card>
      <div className={styles.top}>
        <div className={styles.caption}>{caption}</div>
        <div className={styles.corner}>
          {corner}
          {actions !== undefined && (
            <div className={styles.actions}>{actions}</div>
          )}
        </div>
      </div>
      <p className={styles.text}>{text}</p>
    </Card>
  );
}
