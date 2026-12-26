// Runs at once, or on release while the mouse is pressed: a change that moves
// a button between its press and its release would lose the click.
export function runAfterPress(run: () => void) {
  if (document.querySelector(':active') === null) {
    run();
    return;
  }
  window.addEventListener('mouseup', run, { once: true });
}
