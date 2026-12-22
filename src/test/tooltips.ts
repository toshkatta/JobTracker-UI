import { TOOLTIP_OPEN_DELAY_MS } from '@/shared/ui/TooltipProvider.tsx';

// Twice the open delay: long enough for a tooltip to have opened.
export async function waitOutTooltipDelay() {
  await new Promise((resolve) =>
    setTimeout(resolve, 2 * TOOLTIP_OPEN_DELAY_MS),
  );
}
