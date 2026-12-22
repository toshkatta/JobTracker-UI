import { onlineManager } from '@tanstack/react-query';
import { onTestFinished } from 'vitest';

// What the browser fires when it loses its connection; no request is stopped.
// By the test's end the app no longer listens, so the state is reset directly.
export function loseConnection() {
  window.dispatchEvent(new Event('offline'));
  onTestFinished(() => {
    onlineManager.setOnline(true);
  });
}
