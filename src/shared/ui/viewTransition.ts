import { flushSync } from 'react-dom';

// The module that owns the View Transitions API. The router starts its own
// transitions (its `viewTransition` option); this is for changes it doesn't make.

// A `view-transition-name`, unique on the page as long as its parts are: any
// text becomes a valid CSS identifier, and different parts never share a name.
export function toViewTransitionName(parts: readonly string[]) {
  return ['vt', ...parts.map(escapeNamePart)].join('-');
}

// The change animates as a filter change does; without the API it happens at once.
export function changeWithViewTransition(update: () => void) {
  if (typeof document.startViewTransition !== 'function') {
    update();
    return;
  }
  document.startViewTransition(() => {
    flushSync(update);
  });
}

// The browser draws a running transition over everything, an open modal
// included. What it was changing shows its new state at once.
export function endViewTransition() {
  const transition = document.activeViewTransition;
  // Ended before it is ready, it reports an error no one needs to hear.
  transition?.ready.catch(() => {});
  transition?.skipTransition();
}

function escapeNamePart(part: string) {
  return part.replaceAll(
    /[^A-Za-z0-9]/gu,
    (character) => `_${character.codePointAt(0)?.toString(16)}_`,
  );
}
