import { onTestFinished, vi } from 'vitest';

// Until the test ends, the app takes the page for a reloaded one, whose history
// entry the browser has kept.
export function playPageReload() {
  const [pageLoad] = performance.getEntriesByType('navigation');
  Object.defineProperty(pageLoad, 'type', {
    value: 'reload',
    configurable: true,
  });
  const spy = vi
    .spyOn(performance, 'getEntriesByType')
    .mockReturnValue([pageLoad]);
  onTestFinished(() => {
    spy.mockRestore();
    // Leaves the browser's own getter, on the prototype.
    Reflect.deleteProperty(pageLoad, 'type');
  });
}
