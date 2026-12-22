import { useState } from 'react';

import { Appearing } from '@/shared/ui/Appearing.tsx';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Eye, EyeOff, Info } from '@/shared/ui/icons.ts';

import styles from './StyleGuidePage.module.css';

export function AppearingDemo() {
  const [isShown, setIsShown] = useState(true);

  return (
    <section className={styles.section} aria-labelledby="appearing">
      <h3 id="appearing">Badge that comes and goes, and an icon that swaps</h3>
      <div className={styles.row}>
        <Button
          icon={isShown ? EyeOff : Eye}
          iconTone={isShown ? undefined : 'accent'}
          iconName={isShown ? 'hide' : 'show'}
          label={isShown ? 'Hide the badge' : 'Show the badge'}
          onClick={() => {
            setIsShown(!isShown);
          }}
        />
        <Appearing isShown={isShown}>
          <Badge tone="accent" icon={Info} label="Appearing" />
        </Appearing>
      </div>
    </section>
  );
}
