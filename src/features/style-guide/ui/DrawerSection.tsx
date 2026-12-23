import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { Drawer } from '@/shared/ui/Drawer.tsx';
import { Pencil, Trash2 } from '@/shared/ui/icons.ts';
import { LabelledText } from '@/shared/ui/LabelledText.tsx';
import { MenuRow } from '@/shared/ui/MenuRow.tsx';

import styles from './StyleGuidePage.module.css';

export function DrawerSection() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <section className={styles.section} aria-labelledby="drawer">
      <h2 id="drawer">Drawer</h2>
      <div className={styles.row}>
        <Button onClick={() => setIsOpen(true)}>Open drawer</Button>
      </div>
      <Drawer
        isOpen={isOpen}
        title="Example drawer"
        closeLabel="Close drawer"
        onRequestClose={close}
        heading={
          <LabelledText
            label="Signed in as"
            text="a.rather.long.address.that.wraps@example.com"
          />
        }
      >
        <MenuRow icon={Pencil} onClick={close}>
          Menu row
        </MenuRow>
        <MenuRow icon={Trash2} isLoading onClick={close}>
          Loading row
        </MenuRow>
      </Drawer>
    </section>
  );
}
