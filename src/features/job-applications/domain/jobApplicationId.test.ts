import { describe, expect, it } from 'vitest';

import { isJobApplicationId } from './jobApplicationId.ts';

describe('isJobApplicationId', () => {
  it('accepts a UUID as the API sends it', () => {
    expect(isJobApplicationId('0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a01')).toBe(
      true,
    );
  });

  it('accepts a UUID in capitals, which the API reads too', () => {
    expect(isJobApplicationId('0190A1B2-C3D4-7E5F-8A6B-7C8D9E0F1A01')).toBe(
      true,
    );
  });

  it('rejects a UUID cut short, as a mangled link leaves it', () => {
    expect(isJobApplicationId('0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a0')).toBe(
      false,
    );
  });

  it('rejects text that is no UUID at all', () => {
    expect(isJobApplicationId('not-an-id')).toBe(false);
  });

  it('rejects an empty id', () => {
    expect(isJobApplicationId('')).toBe(false);
  });
});
