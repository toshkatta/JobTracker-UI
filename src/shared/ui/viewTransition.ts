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

function escapeNamePart(part: string) {
  return part.replaceAll(
    /[^A-Za-z0-9]/gu,
    (character) => `_${character.codePointAt(0)?.toString(16)}_`,
  );
}
