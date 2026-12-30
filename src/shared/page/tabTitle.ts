import { useLayoutEffect } from 'react';

const APP_NAME = 'JobTracker';

// Pass `undefined` while the page has no name yet: the tab then names only the app.
export function useTabTitle(pageName: string | undefined) {
  // Not `useEffect`: when React hides this page behind the next one's spinner,
  // it cleans up only layout effects, so the old title would stay.
  useLayoutEffect(() => {
    if (pageName === undefined) {
      return;
    }
    document.title = `${pageName} · ${APP_NAME}`;
    return () => {
      document.title = APP_NAME;
    };
  }, [pageName]);
}

// On Back or Forward, Chrome's tab shows the title last used at that point in
// the history, even a company after a logout. This restores the page's own.
export function keepTabTitle() {
  window.addEventListener('popstate', () => {
    const { title } = document;
    // Blanked first: Chrome ignores a title that hasn't changed.
    document.title = '';
    document.title = title;
  });
}
