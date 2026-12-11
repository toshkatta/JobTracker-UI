import { z } from 'zod';

// The one module that talks to the app's other tabs (ADR 0002): a Web Lock
// that lets one refresh or logout run at a time across them all, and a
// channel that shares what each tab learns about the session.

// Exported for the test helper that plays another tab.
export const SESSION_LOCK_NAME = 'jobtracker:session-lock';
export const SESSION_CHANNEL_NAME = 'jobtracker:session';

// Another tab may run an older or newer build of the app, so what arrives is
// checked rather than trusted.
// A token from a login may belong to a different User than the tab had; one
// from a refresh continues the same session.
const tabMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('loggedIn'), accessToken: z.string() }),
  z.object({ type: z.literal('refreshed'), accessToken: z.string() }),
  z.object({ type: z.literal('logout') }),
]);

export type TabMessage = z.infer<typeof tabMessageSchema>;

const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);

export function tellOtherTabs(message: TabMessage) {
  channel.postMessage(message);
}

export function listenToOtherTabs(onMessage: (message: TabMessage) => void) {
  function readMessage(event: MessageEvent<unknown>) {
    const parsed = tabMessageSchema.safeParse(event.data);
    if (parsed.success) {
      onMessage(parsed.data);
    }
  }
  channel.addEventListener('message', readMessage);
  return () => {
    channel.removeEventListener('message', readMessage);
  };
}

// Runs the task once no other tab, and nothing else in this one, is
// refreshing or logging out.
export function runUnderSessionLock<T>(task: () => Promise<T>) {
  return navigator.locks.request(SESSION_LOCK_NAME, task);
}
