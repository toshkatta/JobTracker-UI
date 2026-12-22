import { countCharacters } from '@/shared/text/countCharacters.ts';

const EXCERPT_MAX_LENGTH = 80;

// The start of a Note on one line, to tell it from the others: cut after a
// whole word, unless its first word alone is too long.
export function getNoteExcerpt(content: string) {
  const line = content.trim().replaceAll(/\s+/g, ' ');
  if (countCharacters(line) <= EXCERPT_MAX_LENGTH) {
    return line;
  }
  // One more than fits: a space there means the last word fits whole.
  const start = [...line].slice(0, EXCERPT_MAX_LENGTH + 1);
  const lastSpace = start.lastIndexOf(' ');
  const end = lastSpace === -1 ? EXCERPT_MAX_LENGTH : lastSpace;
  return `${start.slice(0, end).join('')}…`;
}
