import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const config = {
  plugins: ['./tools/lint/stylelint/unitAllowedList.js'],
  rules: {
    'jobtracker/unit-allowed-list': [['%'], { mediaWidthUnits: ['rem'] }],
  },
};

async function getRejectedUnits(code) {
  const { results } = await stylelint.lint({ code, config });
  return results[0].warnings.map(({ text }) => text.match(/"(.+)"/)[1]);
}

describe('jobtracker/unit-allowed-list', () => {
  it.each([
    '.a { inline-size: 50%; }',
    '@media (width >= 40rem) { .a { inline-size: 50%; } }',
    '@media (40rem <= width < 64rem) { .a { inline-size: 50%; } }',
    '@media (min-width: 40rem) { .a { inline-size: 50%; } }',
    '@media (prefers-reduced-motion: reduce) { .a { inline-size: 50%; } }',
  ])('passes %s', async (code) => {
    expect(await getRejectedUnits(code)).toEqual([]);
  });

  it.each([
    ['.a { inline-size: 10px; }', ['px']],
    ['.a { margin: 2rem; }', ['rem']],
    ['@media (height >= 30rem) { .a { inline-size: 50%; } }', ['rem']],
    ['@media (device-width >= 2rem) { .a { inline-size: 50%; } }', ['rem']],
    ['@media (width >= 40em) { .a { inline-size: 50%; } }', ['em']],
    ['@media (width >= 40rem) { .a { padding: 3px; } }', ['px']],
  ])('flags %s', async (code, units) => {
    expect(await getRejectedUnits(code)).toEqual(units);
  });
});
