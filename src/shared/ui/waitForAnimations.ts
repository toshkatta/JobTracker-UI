// Until the element's own animations have ended or been cut short; at once when
// it has none, as in a part of the page that isn't shown.
export function waitForAnimations(element: Element) {
  return Promise.allSettled(
    element.getAnimations().map((animation) => animation.finished),
  );
}
