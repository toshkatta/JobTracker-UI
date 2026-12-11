import { z } from 'zod';

// Exported for the test helper that plays another tab.
export const SESSION_LOCK_NAME = 'jobtracker:session-lock';
export const SESSION_CHANNEL_NAME = 'jobtracker:session';

// Another tab may run an older or newer build of the app.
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
  function forwardValidMessage(event: MessageEvent<unknown>) {
    const parsed = tabMessageSchema.safeParse(event.data);
    if (parsed.success) {
      onMessage(parsed.data);
    }
  }
  channel.addEventListener('message', forwardValidMessage);
  return () => {
    channel.removeEventListener('message', forwardValidMessage);
  };
}

export function runUnderSessionLock<T>(task: () => Promise<T>) {
  return navigator.locks.request(SESSION_LOCK_NAME, task);
}
