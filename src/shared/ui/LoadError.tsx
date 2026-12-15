import { Button } from './Button.tsx';
import { ErrorMessage } from './ErrorMessage.tsx';

import styles from './LoadError.module.css';

type LoadErrorProps = {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
};

// A section that failed to load, in place of its content, with a retry.
export function LoadError({ message, onRetry, isRetrying }: LoadErrorProps) {
  return (
    <div className={styles.loadError}>
      <ErrorMessage>{message}</ErrorMessage>
      <Button isLoading={isRetrying} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
