type RequestClose = () => void;

// Modals can stack: only the topmost, the last opened, hears Escape.
let closeRequests: readonly RequestClose[] = [];

// On window, not the dialog: popups handle their own Escape first, and once a
// focused button is disabled, key presses no longer reach the dialog.
export function listenForEscape(requestClose: RequestClose) {
  if (closeRequests.length === 0) {
    window.addEventListener('keydown', askTopmostToClose);
  }
  closeRequests = [...closeRequests, requestClose];
  return function stopListening() {
    closeRequests = closeRequests.filter((other) => other !== requestClose);
    if (closeRequests.length === 0) {
      window.removeEventListener('keydown', askTopmostToClose);
    }
  };
}

function askTopmostToClose(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) {
    return;
  }
  // Left to itself, Chrome closes the dialog on a repeated Escape, even when
  // its cancel event is prevented.
  event.preventDefault();
  closeRequests.at(-1)?.();
}
