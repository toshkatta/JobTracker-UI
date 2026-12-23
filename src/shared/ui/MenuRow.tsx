import { Button } from './Button.tsx';
import type { Icon } from './icons.ts';

type MenuRowProps = {
  icon: Icon;
  // A request is running, as in Button.
  isLoading?: boolean;
  onClick: () => void;
  children: string;
};

export function MenuRow({ icon, isLoading, onClick, children }: MenuRowProps) {
  return (
    <Button
      variant="ghost"
      icon={icon}
      isLoading={isLoading}
      isFullWidth
      isStartAligned
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
