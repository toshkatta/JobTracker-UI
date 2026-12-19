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
      statuses: [],
      sort: 'appliedOn',
      direction: 'desc',
      page: 1,
    });
  });

  it('keeps a Status slug, as the links before several Statuses wrote it', () => {
    expect(viewOf({ status: 'interview' })).toMatchObject({
      statuses: ['interview'],
    });
  });

  it('keeps several Status slugs, in lifecycle order whatever order the link has', () => {
    expect(viewOf({ status: 'withdrawn,offer,applied' })).toMatchObject({
      statuses: ['applied', 'offer', 'withdrawn'],
    });
  });

  it('keeps all six Statuses as six, never as every Status', () => {
    expect(
      viewOf({ status: 'applied,interview,offer,accepted,rejected,withdrawn' }),
    ).toMatchObject({
      statuses: [
        'applied',
        'interview',
        'offer',
        'accepted',
        'rejected',
        'withdrawn',
      ],
    });
  });

  it('counts a Status given twice once', () => {
    expect(viewOf({ status: 'offer,interview,offer' })).toMatchObject({
      statuses: ['interview', 'offer'],
    });
  });

  it('drops an unknown slug and keeps the rest', () => {
    expect(viewOf({ status: 'interview,pending,OFFER,offer' })).toMatchObject({
      statuses: ['interview', 'offer'],
    });
  });

  it('skips empty parts', () => {
    expect(viewOf({ status: 'interview,,offer' })).toMatchObject({
      statuses: ['interview', 'offer'],
    });
  });

  it.each(['bogus', 'INTERVIEW', 'Interview', '', ',', 'bogus,pending', 3])(
    'shows every Status for a status of %j, which holds no slug',
    (status) => {
      expect(viewOf({ status }).statuses).toEqual([]);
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
  it.each(['', ',', 'bogus'])(
    'leaves out a status of %j, which holds no slug',
    (status) => {
      expect(listSearchSchema.parse({ status })).toEqual({});
    },
  );

  it('writes the Statuses as one value in lifecycle order, each once, so a view has one URL', () => {
    expect(
      listSearchSchema.parse({ status: 'offer,bogus,,interview,offer' }),
    ).toEqual({ status: 'interview,offer' });
  });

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

  it('keeps the create modal open beside the view, with dialog=new', () => {
    expect(listSearchSchema.parse({ sort: 'company', dialog: 'new' })).toEqual({
      sort: 'company',
      dialog: 'new',
    });
  });

  it('drops a dialog the list has no modal for', () => {
    expect(listSearchSchema.parse({ dialog: 'bogus' })).toEqual({});
  });
});

describe('toListSearch', () => {
  it('leaves the default view with an empty search, a clean URL', () => {
    expect(
      toListSearch({
        statuses: [],
        sort: 'appliedOn',
        direction: 'desc',
        page: 1,
      }),
    ).toEqual({});
  });

  it('keeps a Status filter and a page past the first', () => {
    expect(
      toListSearch({
        statuses: ['offer'],
        sort: 'appliedOn',
        direction: 'desc',
        page: 2,
      }),
    ).toEqual({ status: 'offer', page: 2 });
  });

  it('joins several Statuses with commas', () => {
    expect(
      toListSearch({
        statuses: ['interview', 'offer'],
        sort: 'appliedOn',
        direction: 'desc',
        page: 1,
      }),
    ).toEqual({ status: 'interview,offer' });
  });

  it('leaves out the direction a field starts in', () => {
    expect(
      toListSearch({
        statuses: [],
        sort: 'updatedAt',
        direction: 'asc',
        page: 1,
      }),
    ).toEqual({ sort: 'updatedAt' });
  });

  it('keeps a direction the field does not start in', () => {
    expect(
      toListSearch({
        statuses: [],
        sort: 'appliedOn',
        direction: 'asc',
        page: 1,
      }),
    ).toEqual({ direction: 'asc' });
  });

  it('gives a search that opens the same view', () => {
    const view = {
      statuses: ['interview', 'rejected'],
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
