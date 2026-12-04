// Opens a select's list with the selected option at the top of the view, as
// far as the list can scroll. Base UI renders the options, so the selected one
// is found by its ARIA state.
export function scrollSelectedToTop(list: HTMLElement) {
  const selected = list.querySelector<HTMLElement>(
    '[role="option"][aria-selected="true"]',
  );
  if (selected !== null) {
    list.scrollTop =
      selected.offsetTop - Number.parseFloat(getComputedStyle(list).paddingTop);
  }
}
