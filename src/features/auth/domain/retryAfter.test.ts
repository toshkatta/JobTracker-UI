import { describe, expect, it } from 'vitest';

import { formatWait, parseRetryAfter } from './retryAfter.ts';

describe('parseRetryAfter', () => {
  it('reads whole seconds', () => {
    expect(parseRetryAfter('42')).toBe(42);
  });

  it('has no wait when the header is missing', () => {
    expect(parseRetryAfter(null)).toBeUndefined();
  });

  it.each([
    ['empty', ''],
    ['a word', 'soon'],
    ['a fraction', '1.5'],
    ['negative', '-3'],
    ['zero', '0'],
    ['an HTTP date', 'Wed, 21 Oct 2026 07:28:00 GMT'],
    ['a number with a unit', '30s'],
  ])('has no wait when the header is %s', (_case, value) => {
    expect(parseRetryAfter(value)).toBeUndefined();
  });
});

describe('formatWait', () => {
  it.each([
    [42, '42 seconds'],
    [1, '1 second'],
    [59, '59 seconds'],
  ])('says %i seconds under a minute as "%s"', (seconds, wait) => {
    expect(formatWait(seconds)).toBe(wait);
  });

  it.each([
    [60, '1 minute'],
    [61, '2 minutes'],
    [120, '2 minutes'],
    [359, '6 minutes'],
    [3600, '60 minutes'],
  ])('says %i seconds as "%s", in minutes rounded up', (seconds, wait) => {
    expect(formatWait(seconds)).toBe(wait);
  });
});
