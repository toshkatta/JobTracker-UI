import type { Locator } from 'vitest/browser';

const ANIMATED_PROPERTIES = ['gridTemplateRows', 'opacity', 'transform'];

// Notes each animation as it starts, so a slow machine can't miss a short one.
// The spinner's own runs on an SVG and is left out.
export function recordAnimations(container: Locator) {
  const animations: { text: string; properties: string[] }[] = [];
  container.element().addEventListener('animationstart', ({ target }) => {
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const properties = target
      .getAnimations()
      .flatMap(({ effect }) =>
        effect instanceof KeyframeEffect ? effect.getKeyframes() : [],
      )
      .flatMap((keyframe) => Object.keys(keyframe))
      .filter((property) => ANIMATED_PROPERTIES.includes(property));
    animations.push({
      text: target.textContent,
      properties: [...new Set(properties)].toSorted(),
    });
  });
  return animations;
}
