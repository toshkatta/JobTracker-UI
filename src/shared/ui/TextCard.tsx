import type { ReactNode } from 'react';

import { Card } from './Card.tsx';

import styles from './TextCard.module.css';

type TextCardProps = {
  // A muted line above the text, such as when it was written.
  caption: ReactNode;
  // Follows the caption, on a line of its own when it doesn't fit beside it.
  badge?: ReactNode;
  // Icon-only buttons, always in the card's top right corner.
  actions?: ReactNode;
  // Plain text, shown with its line breaks and spaces.
  text: string;
};

export function TextCard({ caption, badge, actions, text }: TextCardProps) {
  return (
    <Card>
      <div className={styles.top}>
        <div className={styles.lead}>
          <div className={styles.caption}>{caption}</div>
          {badge}
        </div>
        {actions !== undefined && (
          <div className={styles.actions}>{actions}</div>
        )}
      </div>
      <p className={styles.text}>{text}</p>
    </Card>
  );
}
