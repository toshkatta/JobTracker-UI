import { describe, expect, it } from 'vitest';

import {
  listSearchSchema,
  toListSearch,
  toListView,
  toStatusCode,
  toStatusName,
} from './listSearch.ts';

// The view a link opens: its search read by the route, then filled in.
function viewOf(search: Record<string, unknown>) {
  return toListView(listSearchSchema.parse(search));
}

describe('the view a link opens', () => {
  it('is the default view for an empty search: every Status, newest Applied On first, page 1', () => {
    expect(viewOf({})).toEqual({
      sort: 'appliedOn',
      direction: 'desc',
      page: 1,
    });
  });

  it('keeps a Status slug', () => {
    expect(viewOf({ status: 'interview' })).toMatchObject({
      status: 'interview',
    });
  });

  it.each(['bogus', 'INTERVIEW', 'Interview', '', 3])(
    'shows every Status for a status of %j, which is no slug',
    (status) => {
      expect(viewOf({ status }).status).toBeUndefined();
    },
  );

  it.each([
    { sort: 'appliedOn', direction: 'desc' },
    { sort: 'company', direction: 'asc' },
    { sort: 'position', direction: 'asc' },
    { sort: 'status', direction: 'asc' },
    { sort: 'salary', direction: 'asc' },
    // Stalest first, the ones to follow up on.
    { sort: 'updatedAt', direction: 'asc' },
  ])(
    'sorts by $sort in its starting direction, $direction, when none is given',
    ({ sort, direction }) => {
      expect(viewOf({ sort })).toMatchObject({ sort, direction });
    },
  );

  it('keeps a direction that is given', () => {
    expect(viewOf({ sort: 'company', direction: 'desc' })).toMatchObject({
      sort: 'company',
      direction: 'desc',
    });
  });

  it('sorts newest Applied On first for a sort field it does not know', () => {
    expect(viewOf({ sort: 'createdAt' })).toMatchObject({
      sort: 'appliedOn',
      direction: 'desc',
    });
  });

  it('starts the field in its own direction for a direction it does not know', () => {
    expect(viewOf({ sort: 'salary', direction: 'up' })).toMatchObject({
      sort: 'salary',
      direction: 'asc',
    });
  });

  it('keeps a page number', () => {
    expect(viewOf({ page: 3 })).toMatchObject({ page: 3 });
  });

  it.each([0, -2, 1.5, 'abc', '2', Number.MAX_SAFE_INTEGER + 1])(
    'shows page 1 for a page of %j, which is no page number',
    (page) => {
      expect(viewOf({ page })).toMatchObject({ page: 1 });
    },
  );
});

describe('the search the route keeps in the URL', () => {
  it('drops what is not part of a view and what is the default', () => {
    expect(
      listSearchSchema.parse({
        status: 'bogus',
        sort: 'company',
        direction: 'asc',
        page: 1,
      }),
    ).toEqual({ sort: 'company' });
  });
});

describe('toListSearch', () => {
  it('leaves the default view with an empty search, a clean URL', () => {
    expect(
      toListSearch({ sort: 'appliedOn', direction: 'desc', page: 1 }),
    ).toEqual({});
  });

  it('keeps a Status filter and a page past the first', () => {
    expect(
      toListSearch({
        status: 'offer',
        sort: 'appliedOn',
        direction: 'desc',
        page: 2,
      }),
    ).toEqual({ status: 'offer', page: 2 });
  });

  it('leaves out the direction a field starts in', () => {
    expect(
      toListSearch({ sort: 'updatedAt', direction: 'asc', page: 1 }),
    ).toEqual({ sort: 'updatedAt' });
  });

  it('keeps a direction the field does not start in', () => {
    expect(
      toListSearch({ sort: 'appliedOn', direction: 'asc', page: 1 }),
    ).toEqual({ direction: 'asc' });
  });

  it('gives a search that opens the same view', () => {
    const view = {
      status: 'rejected',
      sort: 'salary',
      direction: 'desc',
      page: 4,
    } as const;

    expect(viewOf(toListSearch(view))).toEqual(view);
  });
});

describe('toStatusCode', () => {
  it.each([
    { slug: 'applied', code: 'APPLIED' },
    { slug: 'interview', code: 'INTERVIEW' },
    { slug: 'offer', code: 'OFFER' },
    { slug: 'accepted', code: 'ACCEPTED' },
    { slug: 'rejected', code: 'REJECTED' },
    { slug: 'withdrawn', code: 'WITHDRAWN' },
  ] as const)('sends the slug $slug as the code $code', ({ slug, code }) => {
    expect(toStatusCode(slug)).toBe(code);
  });
});

describe('toStatusName', () => {
  it('names a slug as the glossary does', () => {
    expect(toStatusName('withdrawn')).toBe('Withdrawn');
  });
});
