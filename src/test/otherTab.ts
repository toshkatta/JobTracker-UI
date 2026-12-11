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

  function send(message: TabMessage) {
    channel.postMessage(message);
  }

  return {
    receivedAccessTokens: () =>
      receivedMessages.flatMap((message) =>
        message.type === 'accessToken' ? [message.accessToken] : [],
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
    shareAccessToken: (accessToken: string) => {
      send({ type: 'accessToken', accessToken });
    },
    logOut: () => {
      send({ type: 'logout' });
    },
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
