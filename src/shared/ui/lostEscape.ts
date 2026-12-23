type KeyListener = (event: KeyboardEvent) => void;

// Modals can stack: only the topmost, the last opened, hears Escape.
let listeners: readonly KeyListener[] = [];

// A focused button that gets disabled drops focus to the body, outside the
// modal. Escape then misses the modal, and Chrome closes it after a few presses.
export function listenForLostEscape(onEscape: KeyListener) {
  if (listeners.length === 0) {
    // On window, so a popup listening on the document can stop its own Escape.
    window.addEventListener('keydown', passToTopmost);
  }
  listeners = [...listeners, onEscape];
  return function stopListening() {
    listeners = listeners.filter((listener) => listener !== onEscape);
    if (listeners.length === 0) {
      window.removeEventListener('keydown', passToTopmost);
    }
  };
}

function passToTopmost(event: KeyboardEvent) {
  if (event.key === 'Escape' && event.target === document.body) {
    listeners.at(-1)?.(event);
  }
}
