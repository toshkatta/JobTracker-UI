// Prepares a select's freshly opened list for its reveal: scrolls the selected
// option to the top of the view, then marks each option in view with where it
// sits in the visible area, from the top and from the bottom (0 to 1). The CSS
// delays each option's entrance by that much of the reveal, so it appears as
// the clip-path's edge reaches it, whichever way the list opens. Options out of
// view get no mark, so they are simply there when scrolled to.
export function revealOptions(list: HTMLElement) {
  const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  const selected = options.find(
    (option) => option.getAttribute('aria-selected') === 'true',
  );
  if (selected !== undefined) {
    list.scrollTop =
      selected.offsetTop - Number.parseFloat(getComputedStyle(list).paddingTop);
  }

  const visibleHeight = list.clientHeight;
  for (const option of options) {
    const top = option.offsetTop - list.scrollTop;
    const bottom = top + option.offsetHeight;
    if (bottom <= 0 || top >= visibleHeight) {
      continue;
    }
    option.style.setProperty(
      '--reveal-from-top',
      String(toFraction({ part: top, whole: visibleHeight })),
    );
    option.style.setProperty(
      '--reveal-from-bottom',
      String(
        toFraction({ part: visibleHeight - bottom, whole: visibleHeight }),
      ),
    );
    option.dataset.reveal = '';
  }
}

function toFraction({ part, whole }: { part: number; whole: number }) {
  return Math.min(Math.max(part / whole, 0), 1);
}
