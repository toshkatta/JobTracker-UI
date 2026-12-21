import type { ParsedLocation, RegisteredRouter } from '@tanstack/react-router';

// Where the next navigation, such as going back, lands. Await this rather than
// poll the URL, which may hold the expected value before the navigation runs.
export function nextResolvedLocation(router: RegisteredRouter) {
  return new Promise<ParsedLocation>((resolve) => {
    const unsubscribe = router.subscribe('onResolved', (event) => {
      unsubscribe();
      resolve(event.toLocation);
    });
  });
}
