// What is on top of the page, from when it opens until its closing animation
// has finished. Modals can stack, so each kind is counted.
let modalCount = 0;
let popupCount = 0;
let waitingForNoModal: (() => void)[] = [];

// For the dialog every modal and drawer is built on. Returns the release.
export function markModalOnScreen() {
  modalCount += 1;
  return function releaseModal() {
    modalCount -= 1;
    if (modalCount === 0) {
      runWaiting();
    }
  };
}

export function isModalOnScreen() {
  return modalCount > 0;
}

// Runs once, when the last modal on screen has gone.
export function runOnceModalsGone(run: () => void) {
  waitingForNoModal = [...waitingForNoModal, run];
}

// For a control's popup, such as a select's list. Returns the release.
export function markPopupOnScreen() {
  popupCount += 1;
  return function releasePopup() {
    popupCount -= 1;
  };
}

export function isPopupOnScreen() {
  return popupCount > 0;
}

function runWaiting() {
  const waiting = waitingForNoModal;
  waitingForNoModal = [];
  waiting.forEach((run) => {
    run();
  });
}
