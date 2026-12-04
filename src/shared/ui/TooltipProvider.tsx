import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactNode } from 'react';

// How long the pointer rests on a trigger before its tooltip opens: almost at
// once, but not while the pointer only passes over. While one tooltip is
// showing, the next opens at once.
export const TOOLTIP_OPEN_DELAY_MS = 100;

// Placed once at the app root, so tooltips share one delay.
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <BaseTooltip.Provider delay={TOOLTIP_OPEN_DELAY_MS}>
      {children}
    </BaseTooltip.Provider>
  );
}
