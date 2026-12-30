// False for a page opened by a link, the address bar, or back and forward.
export function isReloadedPage() {
  return performance
    .getEntriesByType('navigation')
    .some(
      (entry) =>
        entry instanceof PerformanceNavigationTiming && entry.type === 'reload',
    );
}
