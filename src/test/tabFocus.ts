// What the browser fires when the User switches back to the tab; TanStack
// Query refetches what is on screen.
export function switchBackToTab() {
  window.dispatchEvent(new Event('visibilitychange'));
}
