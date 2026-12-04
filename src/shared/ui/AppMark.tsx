import styles from './AppMark.module.css';
import { BriefcaseBusiness } from './icons.ts';

type AppMarkProps = {
  // Large on the login and register cards, small beside the app name.
  size?: 'small' | 'large';
};

// The app's mark. Decorative: the app name always sits near it.
export function AppMark({ size = 'large' }: AppMarkProps) {
  return (
    <span className={styles[size]}>
      <BriefcaseBusiness aria-hidden className={styles.icon} />
    </span>
  );
}
