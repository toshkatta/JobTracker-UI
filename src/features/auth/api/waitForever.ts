// For what a session that has ended still asked for: it neither succeeds nor
// fails, so nobody hears of it. Whoever ended the session clears what waits.
export function waitForever() {
  return new Promise<never>(() => {});
}
