import {
  SESSION_CHANNEL_NAME,
  SESSION_LOCK_NAME,
  type TabMessage,
} from '@/features/auth/api/otherTabs.ts';

// What the test does when it plays another tab of the app, released after
// each test so a failed one can't leave the lock held or the channel open.
const cleanUps = new Set<() => void>();

// Plays another tab of the app: it holds the same Web Lock and talks on the
// same BroadcastChannel as a real one, so the rendered app can't tell the
// difference.
export function openOtherTab() {
  const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
  // Everything the rendered app told the other tabs.
  const receivedMessages: TabMessage[] = [];
  channel.addEventListener('message', (event: MessageEvent<TabMessage>) => {
    receivedMessages.push(event.data);
  });
  cleanUps.add(() => {
    channel.close();
  });

  // Resolves once the rendered app has the message. Nothing orders a
  // channel message against a lock being granted, so a test that released the
  // lock straight after posting could have the app take it before the message
  // arrived. A channel delivers to its receivers in the order they were
  // created, in tasks of one queue (HTML spec, BroadcastChannel postMessage),
  // so once a receiver opened after the app's has it, the app has it too.
  async function send(message: TabMessage) {
    const echo = new BroadcastChannel(SESSION_CHANNEL_NAME);
    const delivered = new Promise<void>((resolve) => {
      echo.addEventListener('message', () => {
        resolve();
      });
    });
    channel.postMessage(message);
    await delivered;
    echo.close();
  }

  return {
    // The tokens the rendered app shared after logging in, or refreshing.
    receivedTokens: ({ type }: { type: 'loggedIn' | 'refreshed' }) =>
      receivedMessages.flatMap((message) =>
        message.type === type ? [message.accessToken] : [],
      ),
    hasReceivedLogout: () =>
      receivedMessages.some((message) => message.type === 'logout'),
    // Takes the session lock, as a tab does while it refreshes or logs out,
    // and resolves once it holds it with the function that releases it.
    holdSessionLock: () =>
      new Promise<() => void>((resolveHeld) => {
        void navigator.locks.request(
          SESSION_LOCK_NAME,
          () =>
            new Promise<void>((release) => {
              cleanUps.add(release);
              resolveHeld(release);
            }),
        );
      }),
    shareRefreshedToken: (accessToken: string) =>
      send({ type: 'refreshed', accessToken }),
    // As when the User, or someone else, logs in in the other tab.
    shareLogin: (accessToken: string) =>
      send({ type: 'loggedIn', accessToken }),
    logOut: () => send({ type: 'logout' }),
  };
}

// Whether something, such as the rendered app, is queued for the session
// lock behind the tab that holds it.
export async function isAnyoneWaitingForSessionLock() {
  const { pending = [] } = await navigator.locks.query();
  return pending.some(({ name }) => name === SESSION_LOCK_NAME);
}

export function closeOtherTabs() {
  cleanUps.forEach((cleanUp) => {
    cleanUp();
  });
  cleanUps.clear();
}
