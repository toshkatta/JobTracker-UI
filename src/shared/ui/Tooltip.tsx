import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement } from 'react';

import { usePopupPlacement } from './popupContainer.ts';

import styles from './Tooltip.module.css';

// --space-1: Base UI takes the trigger-to-tooltip gap in pixels.
const TOOLTIP_OFFSET_PX = 4;

type TooltipProps = {
  text: string;
  // The trigger stays rendered but shows no tooltip, such as a disabled button.
  disabled?: boolean;
  // The trigger: one element that takes a ref and the event handlers.
  children: ReactElement;
};

// Visual only: the trigger must already be named by the same text.
export function Tooltip({ text, disabled = false, children }: TooltipProps) {
  const { container, positionMethod } = usePopupPlacement();

  return (
    <BaseTooltip.Root disabled={disabled} disableHoverablePopup>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal container={container}>
        <BaseTooltip.Positioner
          positionMethod={positionMethod}
          side="top"
          sideOffset={TOOLTIP_OFFSET_PX}
        >
          <BaseTooltip.Popup aria-hidden className={styles.tooltip}>
            {text}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
