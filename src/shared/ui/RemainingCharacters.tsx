import { countCharacters } from '@/shared/text/countCharacters.ts';

import { joinTokens } from './joinTokens.ts';

import styles from './RemainingCharacters.module.css';

const MAX_REMAINING_SHOWN = 200;

type RemainingCharactersProps = {
  text: string;
  maxLength: number;
};

// Always in the page, even while empty: a screen reader announces only what
// changes inside a status it already knows.
export function RemainingCharacters({
  text,
  maxLength,
}: RemainingCharactersProps) {
  const remaining = maxLength - countCharacters(text);

  return (
    <output
      className={joinTokens([styles.count, remaining < 0 && styles.isOver])}
    >
      {remaining <= MAX_REMAINING_SHOWN && describeRemaining(remaining)}
    </output>
  );
}

function describeRemaining(remaining: number) {
  const count = Math.abs(remaining);
  const characters = count === 1 ? 'character' : 'characters';
  return remaining < 0
    ? `${count} ${characters} over the limit`
    : `${count} ${characters} left`;
}
