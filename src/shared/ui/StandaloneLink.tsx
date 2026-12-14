import { createLink } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

import type { Icon } from './icons.ts';

import styles from './StandaloneLink.module.css';

// A router link on its own, outside running text, such as "Back to the list".
export const StandaloneLink = createLink(StandaloneLinkAnchor);

type StandaloneLinkAnchorProps = ComponentPropsWithRef<'a'> & {
  icon?: Icon;
};

function StandaloneLinkAnchor({
  icon: LeadingIcon,
  children,
  ...anchorProps
}: StandaloneLinkAnchorProps) {
  return (
    <a {...anchorProps} className={styles.link}>
      {LeadingIcon !== undefined && (
        <LeadingIcon aria-hidden className={styles.icon} />
      )}
      {children}
    </a>
  );
}
