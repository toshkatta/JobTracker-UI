import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Checkbox } from '@/shared/ui/Checkbox.tsx';
import { Plus, Trash2 } from '@/shared/ui/icons.ts';

import styles from './StyleGuidePage.module.css';

export function LoadingButtonDemo() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="loading-button">
      <h3 id="loading-button">Loading button</h3>
      <div className={styles.row}>
        <Button variant="primary" isLoading={isLoading}>
          Save changes
        </Button>
        <Button variant="danger" icon={Trash2} isLoading={isLoading}>
          Delete
        </Button>
        <Button
          variant="ghost"
          icon={Plus}
          iconSize="medium"
          label="Add"
          isLoading={isLoading}
        />
        <Checkbox
          label="Loading"
          checked={isLoading}
          onChange={(event) => {
            setIsLoading(event.target.checked);
          }}
        />
      </div>
    </section>
  );
}
