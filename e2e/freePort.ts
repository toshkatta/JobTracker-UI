import { createServer } from 'node:net';

// Resolves with `preferred` when nothing listens on it, or else with a port
// the OS picks. The host matches the server's: the app must run on localhost.
export async function findFreePort({
  preferred,
  host,
}: {
  preferred: number;
  host: string;
}) {
  return (
    (await listenBriefly({ port: preferred, host })) ??
    (await listenBriefly({ port: 0, host }))
  );
}

// The port it could listen on, or undefined when it is taken.
function listenBriefly({ port, host }: { port: number; host: string }) {
  return new Promise<number | undefined>((resolve) => {
    const server = createServer();
    server.once('error', () => {
      resolve(undefined);
    });
    server.listen(port, host, () => {
      const address = server.address();
      const bound = typeof address === 'object' ? address?.port : undefined;
      server.close(() => {
        resolve(bound);
      });
    });
  });
}
