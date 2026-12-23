import { useState } from 'react';

import { EllipsisText } from '@/shared/ui/EllipsisText.tsx';
import { LabelledText } from '@/shared/ui/LabelledText.tsx';
import { PageHeader } from '@/shared/ui/PageHeader.tsx';
import { ThemeToggle } from '@/shared/ui/ThemeToggle.tsx';
import { ThemeToggleRow } from '@/shared/ui/ThemeToggleRow.tsx';
import { VisuallyHidden } from '@/shared/ui/VisuallyHidden.tsx';

import { useSession } from '../api/useSession.ts';
import { LogoutButton } from './LogoutButton.tsx';
import { LogoutRow } from './LogoutRow.tsx';

type ProtectedHeaderProps = {
  email: string;
};

// Every protected page's header: who is signed in, the theme and logging out.
export function ProtectedHeader({ email }: ProtectedHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isLoggingOut } = useSession();

  return (
    <PageHeader
      appName="JobTracker"
      note={
        <>
          <VisuallyHidden>Signed in as </VisuallyHidden>
          <EllipsisText text={email} />
        </>
      }
      menu={{
        isOpen: isMenuOpen,
        setIsOpen: setIsMenuOpen,
        canClose: !isLoggingOut,
        heading: <LabelledText label="Signed in as" text={email} />,
        content: (
          <>
            <ThemeToggleRow />
            <LogoutRow onFailed={() => setIsMenuOpen(false)} />
          </>
        ),
      }}
    >
      <ThemeToggle />
      <LogoutButton />
    </PageHeader>
  );
}
