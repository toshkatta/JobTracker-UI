import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode } from 'react';

import { usePopupContainer } from './popupContainer.ts';
import styles from './Tooltip.module.css';

// How long the pointer rests on a trigger before its tooltip opens. While one
// tooltip is showing, the next opens at once.
const OPEN_DELAY_MS = 500;

// --space-1: Base UI takes the gap between the trigger and the tooltip in
// pixels.
const TOOLTIP_OFFSET_PX = 4;

// Placed once at the app root, so tooltips share one delay.
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <BaseTooltip.Provider delay={OPEN_DELAY_MS}>
      {children}
    </BaseTooltip.Provider>
  );
}

type TooltipProps = {
  text: string;
  // The trigger stays rendered but shows no tooltip, such as a disabled button.
  disabled?: boolean;
  // The trigger: one element that takes a ref and the event handlers.
  children: ReactElement;
};

// Shows a short text below its trigger on hover and keyboard focus. It is
// visual only: the trigger must already be named by the same text.
export function Tooltip({ text, disabled = false, children }: TooltipProps) {
  const container = usePopupContainer();

  return (
    <BaseTooltip.Root disabled={disabled} disableHoverablePopup>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal container={container}>
        <BaseTooltip.Positioner side="bottom" sideOffset={TOOLTIP_OFFSET_PX}>
          <BaseTooltip.Popup aria-hidden className={styles.tooltip}>
            {text}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
