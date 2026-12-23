import { Link } from '@tanstack/react-router';
import { useRef, type ReactNode } from 'react';

import { AppMark } from './AppMark.tsx';
import { Button } from './Button.tsx';
import { Drawer } from './Drawer.tsx';
import { Menu } from './icons.ts';
import { useOnMediaMatch } from './useOnMediaMatch.ts';
import { useOnPageChange } from './useOnPageChange.ts';

import styles from './PageHeader.module.css';

// The breakpoint in PageHeader.module.css, from which the menu isn't needed.
const WIDE_QUERY = '(width >= 48rem)';

// Stands in for the note and the controls on narrow screens.
type HeaderMenu = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  // Off while an action in the menu runs: Escape, the close button and the
  // backdrop do nothing.
  canClose: boolean;
  // Beside the drawer's close button.
  heading: ReactNode;
  content: ReactNode;
};

type PageHeaderProps = {
  appName: string;
  // A line on the right, such as who is signed in. It shrinks first, so text
  // that can be long goes in an EllipsisText.
  note: ReactNode;
  menu: HeaderMenu;
  // Controls on the far right, such as the theme toggle.
  children: ReactNode;
};

// Must be a PageLayout's header, or it covers its own controls' tooltips.
export function PageHeader({ appName, note, menu, children }: PageHeaderProps) {
  const homeLinkRef = useRef<HTMLAnchorElement>(null);
  const closeMenu = () => menu.setIsOpen(false);
  useOnMediaMatch({ query: WIDE_QUERY, onMatch: closeMenu });
  // The header stays between pages, so the menu would stay over the new one.
  useOnPageChange(closeMenu);

  function requestCloseMenu() {
    if (menu.canClose) {
      closeMenu();
    }
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link ref={homeLinkRef} to="/" className={styles.appName}>
            <AppMark size="small" />
            {appName}
          </Link>
          <div className={styles.controls}>
            <p className={styles.note}>{note}</p>
            {children}
          </div>
          <div className={styles.menuButton}>
            <Button
              icon={Menu}
              iconSize="medium"
              label="Open menu"
              onClick={() => menu.setIsOpen(true)}
            />
          </div>
        </div>
      </header>
      <Drawer
        isOpen={menu.isOpen}
        title="Menu"
        closeLabel="Close menu"
        onRequestClose={requestCloseMenu}
        // Widening the window hides the button that opened it.
        focusTargetWithoutOpener={homeLinkRef}
        heading={menu.heading}
      >
        {menu.content}
      </Drawer>
    </>
  );
}
