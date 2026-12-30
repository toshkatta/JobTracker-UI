import { BriefcaseBusiness } from './icons.ts';

import styles from './AppMark.module.css';

type AppMarkProps = {
  // Large on the login and register cards, small beside the app name.
  size?: 'small' | 'large';
};

// Decorative: the app name always sits near it. public/favicon.svg is the same
// mark, so a change here goes there too.
export function AppMark({ size = 'large' }: AppMarkProps) {
  return (
    <span className={styles[size]}>
      <BriefcaseBusiness aria-hidden className={styles.icon} />
    </span>
  );
}
