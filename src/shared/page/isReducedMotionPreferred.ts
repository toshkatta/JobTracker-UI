// For motion CSS can't turn off, such as a smooth scroll started by code.
export function isReducedMotionPreferred() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
