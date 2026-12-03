import { createLink } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

import styles from './LinkCard.module.css';

function LinkCardAnchor({
  children,
  ...anchorProps
}: ComponentPropsWithRef<'a'>) {
  return (
    <a {...anchorProps} className={styles.linkCard}>
      {children}
    </a>
  );
}

// A card whose whole surface is one router link, named by its content.
export const LinkCard = createLink(LinkCardAnchor);
