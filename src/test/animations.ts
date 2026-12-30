import { expect, onTestFinished, vi } from 'vitest';
import type { Locator } from 'vitest/browser';

// What each property's animation looks like. A margin slides what is below, if
// anything there has to move.
const MOTIONS: Record<string, 'fade' | 'fold' | 'scale' | 'slide'> = {
  gridTemplateRows: 'fold',
  marginBottom: 'slide',
  opacity: 'fade',
  transform: 'scale',
};
const START_EVENTS = ['animationstart', 'transitionrun'];

// Notes each animation as it starts, so a slow machine can't miss a short one.
// Leaves out colour changes, the spinner (an SVG) and a modal opening or closing.
export function recordAnimations(container: Locator) {
  const recorded: { text: string; motions: string[] }[] = [];
  const seen = new WeakSet<Animation>();
  function record({ target }: Event) {
    if (!(target instanceof HTMLElement) || target.closest('dialog') !== null) {
      return;
    }
    // Each property a transition changes sends an event of its own.
    const started = target
      .getAnimations()
      .filter((animation) => !seen.has(animation));
    started.forEach((animation) => seen.add(animation));
    const motions = started
      .flatMap(({ effect }) =>
        effect instanceof KeyframeEffect ? effect.getKeyframes() : [],
      )
      .flatMap((keyframe) => Object.keys(keyframe))
      .flatMap((property) => MOTIONS[property] ?? []);
    if (motions.length > 0) {
      recorded.push({
        text: target.textContent,
        motions: [...new Set(motions)].toSorted(),
      });
    }
  }
  START_EVENTS.forEach((type) => {
    container.element().addEventListener(type, record);
  });
  return recorded;
}

// Waits for a running filter change to finish animating. Chrome reports one that
// the next change cuts short as an unhandled error.
export async function waitForViewTransition() {
  await document.activeViewTransition?.finished;
}

// Whether a filter change animates: the router starts a view transition for it.
export function spyOnViewTransitions() {
  const startTransition = vi.spyOn(document, 'startViewTransition');
  onTestFinished(() => startTransition.mockRestore());
  return startTransition;
}

// Makes the filter change that is animating take seconds, so a test that acts
// meanwhile is never too late. It still ends on its own.
export async function slowViewTransition() {
  await expect.poll(() => document.activeViewTransition).toBeTruthy();
  await document.activeViewTransition?.ready;
  document
    .getAnimations()
    .filter(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.pseudoElement?.startsWith('::view-transition') === true,
    )
    .forEach((animation) => animation.updatePlaybackRate(0.05));
}

// Stops each animation that starts at a given moment of it, so a slow machine
// can't run past it. Returns the function that stops holding later ones.
export function holdAnimationsAt({
  container,
  ms,
}: {
  container: Locator;
  ms: number;
}) {
  const listening = new AbortController();
  function hold({ target }: Event) {
    if (target instanceof HTMLElement) {
      target.getAnimations().forEach((animation) => {
        animation.pause();
        animation.currentTime = ms;
      });
    }
  }
  START_EVENTS.forEach((type) => {
    container
      .element()
      .addEventListener(type, hold, { signal: listening.signal });
  });
  return () => listening.abort();
}

// Holds a modal or a list once it starts closing, so a test can't act too late:
// await `expectClosingHeld()`, act, then call `finishClosing()`.
export async function holdClosing(closing: Locator) {
  const element = closing.element();
  // The hold would freeze the opening too.
  await waitForOpening(closing);
  const stopHolding = holdAnimationsAt({ container: closing, ms: 50 });
  return {
    expectClosingHeld: () =>
      expect
        .poll(() => element.getAnimations().filter(isPaused).length)
        .toBeGreaterThan(0),
    finishClosing: () => {
      stopHolding();
      finishHeldAnimations(element);
    },
  };
}

// Waits until a modal or a list has finished opening. Base UI marks a list until
// it starts to open: closed before then, the list goes at once, with no animation.
export async function waitForOpening(opening: Locator) {
  await expect.element(opening).not.toHaveAttribute('data-starting-style');
  await Promise.all(
    opening
      .element()
      .getAnimations()
      .map(({ finished }) => finished),
  );
}

// Ends the animations `holdAnimationsAt` has stopped.
export function finishHeldAnimations(element: Element) {
  getHeldAnimations(element).forEach((animation) => animation.finish());
}

export function getHeldAnimations(element: Element) {
  return element.getAnimations({ subtree: true }).filter(isPaused);
}

function isPaused({ playState }: Animation) {
  return playState === 'paused';
}
