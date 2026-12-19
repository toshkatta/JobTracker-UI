// Types for the custom browser commands defined in vitest.config.ts.
declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateColorScheme: (scheme: 'light' | 'dark' | null) => Promise<void>;
    emulateReducedMotion: (motion: 'reduce' | null) => Promise<void>;
  }
}

export {};
