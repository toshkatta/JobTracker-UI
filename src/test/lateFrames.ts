import { onTestFinished } from 'vitest';

const LATE_FRAME_MS = 50;

// Draws every frame after timers that are already due, as a busy browser can.
export function delayFrames() {
  const requestFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = (callback) =>
    window.setTimeout(() => callback(performance.now()), LATE_FRAME_MS);
  onTestFinished(() => {
    window.requestAnimationFrame = requestFrame;
  });
}

export async function waitOutLateFrames() {
  await new Promise((resolve) => setTimeout(resolve, 2 * LATE_FRAME_MS));
}
