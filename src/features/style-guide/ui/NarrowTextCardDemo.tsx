import { useState } from 'react';

import { AppearingBadge } from '@/shared/ui/AppearingBadge.tsx';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Eye, EyeOff, Info, Pencil, Trash2 } from '@/shared/ui/icons.ts';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import styles from './NarrowTextCardDemo.module.css';
import pageStyles from './StyleGuidePage.module.css';

export function NarrowTextCardDemo() {
  const [isShown, setIsShown] = useState(true);

  return (
    <>
      <h3>Narrow text card, with a badge that comes and goes</h3>
      <p className={pageStyles.label}>
        The buttons stay in the corner. The caption wraps beside them, and the
        badge has a line of its own, which slides open and closed.
      </p>
      <div className={styles.narrow}>
        <TextCard
          caption="2 Dec 2026, 14:00 · updated 9 Dec 2026, 09:30"
          badge={
            <AppearingBadge isShown={isShown}>
              <Badge tone="accent" icon={Info} label="Appearing" />
            </AppearingBadge>
          }
          actions={
            <>
              <Button
                icon={isShown ? EyeOff : Eye}
                iconTone={isShown ? undefined : 'accent'}
                iconName={isShown ? 'hide' : 'show'}
                label={isShown ? 'Hide the badge' : 'Show the badge'}
                onClick={() => {
                  setIsShown(!isShown);
                }}
              />
              <Button icon={Pencil} iconTone="blue" label="Edit card" />
              <Button icon={Trash2} iconTone="red" label="Delete card" />
            </>
          }
          text="Some text under the badge."
        />
      </div>
    </>
  );
}
