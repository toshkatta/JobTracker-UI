import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';

// What a User sees move, whatever CSS properties do it.
const MOTIONS: Record<string, 'fade' | 'fold' | 'scale'> = {
  gridTemplateRows: 'fold',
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

// Holds a modal once it starts closing, so what a test does meanwhile is never
// too late: await `expectClosingHeld()`, act, then call `finishClosing()`.
export async function holdClosing(modal: Locator) {
  const dialog = modal.element();
  // Wait for the opening to end first: the hold would freeze it too.
  await Promise.all(dialog.getAnimations().map(({ finished }) => finished));
  const stopHolding = holdAnimationsAt({ container: modal, ms: 50 });
  return {
    expectClosingHeld: () =>
      expect
        .poll(() => dialog.getAnimations().filter(isPaused).length)
        .toBeGreaterThan(0),
    finishClosing: () => {
      stopHolding();
      dialog
        .getAnimations({ subtree: true })
        .filter(isPaused)
        .forEach((animation) => animation.finish());
    },
  };
}

function isPaused({ playState }: Animation) {
  return playState === 'paused';
}
