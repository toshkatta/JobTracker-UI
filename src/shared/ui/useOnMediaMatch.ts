import { useEffect, useEffectEvent } from 'react';

type OnMediaMatchOptions = {
  query: string;
  onMatch: () => void;
};

// Calls back when the media query starts to match, not when it already does.
export function useOnMediaMatch({ query, onMatch }: OnMediaMatchOptions) {
  const reportMatch = useEffectEvent(onMatch);

  useEffect(() => {
    const media = matchMedia(query);
    const listening = new AbortController();
    media.addEventListener(
      'change',
      ({ matches }) => {
        if (matches) {
          reportMatch();
        }
      },
      { signal: listening.signal },
    );
    return () => {
      listening.abort();
    };
  }, [query]);
}
