import { Button } from '@/shared/ui/Button.tsx';
import { notify } from '@/shared/ui/notify.ts';

import styles from './StyleGuidePage.module.css';

export function ToastSection() {
  return (
    <section className={styles.section} aria-labelledby="toast">
      <h2 id="toast">Toast</h2>
      <div className={styles.row}>
        <Button
          onClick={() => {
            notify.success('Job application saved');
          }}
        >
          Show success toast
        </Button>
        <Button
          onClick={() => {
            notify.info('Your session expired. Log in again.');
          }}
        >
          Show info toast
        </Button>
        <Button
          onClick={() => {
            notify.error("Couldn't save the job application. Try again.");
          }}
        >
          Show error toast
        </Button>
        <Button
          onClick={() => {
            notify.info(
              'A message too long for one line wraps onto the next, so every word of it stays readable on any screen.',
            );
          }}
        >
          Show long toast
        </Button>
      </div>
    </section>
  );
}
