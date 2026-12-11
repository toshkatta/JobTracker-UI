import {
  SESSION_CHANNEL_NAME,
  SESSION_LOCK_NAME,
  type TabMessage,
} from '@/features/auth/api/otherTabs.ts';

// Released after each test, so a failed one can't leave the lock held.
const cleanUps = new Set<() => void>();

// The same lock and channel a real tab uses, so the app can't tell.
export function openOtherTab() {
  const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
  const receivedMessages: TabMessage[] = [];
  channel.addEventListener('message', (event: MessageEvent<TabMessage>) => {
    receivedMessages.push(event.data);
  });
  cleanUps.add(() => {
    channel.close();
  });

  // Resolves once the app has the message, since nothing orders a message
  // before a lock grant. A channel delivers in the order its receivers were
  // created (HTML spec), so once a newer receiver has it, the app has too.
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
    receivedTokens: ({ type }: { type: 'loggedIn' | 'refreshed' }) =>
      receivedMessages.flatMap((message) =>
        message.type === type ? [message.accessToken] : [],
      ),
    hasReceivedLogout: () =>
      receivedMessages.some((message) => message.type === 'logout'),
    // Resolves with the release function once it holds the lock.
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
    shareLogin: (accessToken: string) =>
      send({ type: 'loggedIn', accessToken }),
    logOut: () => send({ type: 'logout' }),
  };
}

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
