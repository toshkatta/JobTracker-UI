import { describe, expect, it } from 'vitest';

import { toApiPage } from './toApiPage.ts';

describe('toApiPage', () => {
  it('turns the first page people see into the API page 0', () => {
    expect(toApiPage(1)).toBe(0);
  });

  it('turns page 3 into the API page 2', () => {
    expect(toApiPage(3)).toBe(2);
  });
});
