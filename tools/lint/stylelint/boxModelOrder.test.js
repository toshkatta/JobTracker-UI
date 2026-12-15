import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const config = {
  plugins: ['./tools/lint/stylelint/boxModelOrder.js'],
  rules: { 'jobtracker/box-model-order': true },
};

async function getWarnings(code) {
  const { results } = await stylelint.lint({ code, config });
  return results[0].warnings.map(({ text }) => text);
}

describe('jobtracker/box-model-order', () => {
  it.each([
    '.a { margin: 0; border: 0; padding: 0; }',
    '.a { margin-block: 0; border-radius: 0; padding-inline: 0; }',
    '.a { display: flex; border: 0; color: red; padding: 0; }',
    '.a { padding: 0; }',
    '.a { border: 0; border-radius: 0; }',
    '.a { padding: 0; } .b { margin: 0; }',
    '.a { border-spacing: 0; margin: 0; }',
  ])('passes %s', async (code) => {
    expect(await getWarnings(code)).toEqual([]);
  });

  it.each([
    [
      '.a { padding: 0; border: 0; }',
      [
        'Expected "border" before "padding": the box model, from the outside in (jobtracker/box-model-order)',
      ],
    ],
    [
      '.a { border-radius: 0; margin: 0; }',
      [
        'Expected "margin" before "border-radius": the box model, from the outside in (jobtracker/box-model-order)',
      ],
    ],
    [
      '.a { padding-inline: 0; display: grid; margin-block: 0; }',
      [
        'Expected "margin-block" before "padding-inline": the box model, from the outside in (jobtracker/box-model-order)',
      ],
    ],
    [
      '@media (width >= 40rem) { .a { padding: 0; border: 0; } }',
      [
        'Expected "border" before "padding": the box model, from the outside in (jobtracker/box-model-order)',
      ],
    ],
  ])('flags %s', async (code, warnings) => {
    expect(await getWarnings(code)).toEqual(warnings);
  });
});
