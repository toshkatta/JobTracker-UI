import { describe, expect, it } from 'vitest';

import { ANY_APPLIED_ON } from './appliedOnFilter.ts';
import {
  countMoreFilters,
  isFilteredView,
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

const NINE_TEXT = '2026-12-01T09:00Z';
const TEN_TEXT = '2026-12-01T10:00Z';
const NINE = new Date(NINE_TEXT);
const TEN = new Date(TEN_TEXT);

describe('the view a link opens', () => {
  it('is the default view for an empty search: no filters, newest Applied On first, page 1', () => {
    expect(viewOf({})).toEqual({
      searchText: '',
      statuses: [],
      appliedOn: ANY_APPLIED_ON,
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

  it('keeps a search, without the spaces around it', () => {
    expect(viewOf({ q: '  data engineer ' })).toMatchObject({
      searchText: 'data engineer',
    });
  });

  it.each(['', '   '])('searches for nothing with a q of %j', (q) => {
    expect(viewOf({ q })).toMatchObject({ searchText: '' });
  });

  it.each(['100%', 'back_end'])('keeps %j as typed', (q) => {
    expect(viewOf({ q })).toMatchObject({ searchText: q });
  });

  // The router reads `?q=2024` as a number and `?q=true` as a boolean.
  it.each([2024, true, false])('searches for %j as its text', (q) => {
    expect(viewOf({ q })).toMatchObject({ searchText: String(q) });
  });

  it.each([{ q: null }, { q: ['google'] }])(
    'searches for nothing with $q, which is no text',
    ({ q }) => {
      expect(viewOf({ q })).toMatchObject({ searchText: '' });
    },
  );

  it('keeps a search of 100 characters whole', () => {
    expect(viewOf({ q: 'a'.repeat(100) }).searchText).toBe('a'.repeat(100));
  });

  it('cuts a search of 101 characters to 100', () => {
    expect(viewOf({ q: `${'a'.repeat(100)}b` }).searchText).toBe(
      'a'.repeat(100),
    );
  });

  it('counts an emoji as one character, as the API does', () => {
    expect(viewOf({ q: '🚀'.repeat(101) }).searchText).toBe('🚀'.repeat(100));
  });

  it('leaves no space at the end of a search it cuts', () => {
    expect(viewOf({ q: `${'a'.repeat(99)} bc` }).searchText).toBe(
      'a'.repeat(99),
    );
  });

  it.each(['last-7-days', 'last-30-days', 'last-3-months'])(
    'keeps the Applied On preset %s',
    (applied) => {
      expect(viewOf({ applied }).appliedOn).toEqual({
        preset: applied,
        from: null,
        to: null,
      });
    },
  );

  it.each(['last-2-days', 'LAST-7-DAYS', '', 7])(
    'drops an Applied On preset of %j, which is none',
    (applied) => {
      expect(viewOf({ applied }).appliedOn).toEqual(ANY_APPLIED_ON);
    },
  );

  it.each([
    {
      name: 'both ends',
      search: {
        appliedFrom: NINE_TEXT,
        appliedTo: TEN_TEXT,
      },
      from: NINE,
      to: TEN,
    },
    {
      name: 'equal ends',
      search: {
        appliedFrom: NINE_TEXT,
        appliedTo: NINE_TEXT,
      },
      from: NINE,
      to: NINE,
    },
    {
      name: 'only a start',
      search: { appliedFrom: NINE_TEXT },
      from: NINE,
      to: null,
    },
    {
      name: 'only an end',
      search: { appliedTo: TEN_TEXT },
      from: null,
      to: TEN,
    },
  ])('keeps an Applied On range with $name', ({ search, from, to }) => {
    expect(viewOf(search).appliedOn).toEqual({ preset: null, from, to });
  });

  it.each(['2026-12-01', '2026-12-01T09:00:00Z', '2026-02-30T09:00Z', 2026])(
    'drops an end of %j, which is not a UTC minute, and keeps the other',
    (malformed) => {
      expect(
        viewOf({ appliedFrom: malformed, appliedTo: TEN_TEXT }).appliedOn,
      ).toEqual({ preset: null, from: null, to: TEN });
      expect(
        viewOf({ appliedFrom: NINE_TEXT, appliedTo: malformed }).appliedOn,
      ).toEqual({ preset: null, from: NINE, to: null });
    },
  );

  it('drops both ends of a range that starts after its end', () => {
    expect(
      viewOf({
        appliedFrom: TEN_TEXT,
        appliedTo: NINE_TEXT,
      }).appliedOn,
    ).toEqual(ANY_APPLIED_ON);
  });

  it('keeps the preset of a link that has dates too', () => {
    expect(
      viewOf({
        applied: 'last-7-days',
        appliedFrom: NINE_TEXT,
        appliedTo: TEN_TEXT,
      }).appliedOn,
    ).toEqual({ preset: 'last-7-days', from: null, to: null });
  });

  it('keeps the dates of a link whose preset is unknown', () => {
    expect(
      viewOf({ applied: 'yesterday', appliedFrom: NINE_TEXT }).appliedOn,
    ).toEqual({ preset: null, from: NINE, to: null });
  });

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
  it.each(['', '   '])('leaves out a q of %j', (q) => {
    expect(listSearchSchema.parse({ q })).toEqual({});
  });

  it('writes the search without the spaces around it, so a view has one URL', () => {
    expect(listSearchSchema.parse({ q: ' google ' })).toEqual({ q: 'google' });
  });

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

  it('writes only the preset of a link that has dates too', () => {
    expect(
      listSearchSchema.parse({
        applied: 'last-7-days',
        appliedFrom: NINE_TEXT,
      }),
    ).toEqual({ applied: 'last-7-days' });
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
});

describe('toListSearch', () => {
  it('leaves the default view with an empty search, a clean URL', () => {
    expect(
      toListSearch({
        searchText: '',
        statuses: [],
        appliedOn: ANY_APPLIED_ON,
        sort: 'appliedOn',
        direction: 'desc',
        page: 1,
      }),
    ).toEqual({});
  });

  it('keeps a Status filter and a page past the first', () => {
    expect(
      toListSearch({
        searchText: '',
        statuses: ['offer'],
        appliedOn: ANY_APPLIED_ON,
        sort: 'appliedOn',
        direction: 'desc',
        page: 2,
      }),
    ).toEqual({ status: 'offer', page: 2 });
  });

  it('joins several Statuses with commas', () => {
    expect(
      toListSearch({
        searchText: '',
        statuses: ['interview', 'offer'],
        appliedOn: ANY_APPLIED_ON,
        sort: 'appliedOn',
        direction: 'desc',
        page: 1,
      }),
    ).toEqual({ status: 'interview,offer' });
  });

  it('leaves out the direction a field starts in', () => {
    expect(
      toListSearch({
        searchText: '',
        statuses: [],
        appliedOn: ANY_APPLIED_ON,
        sort: 'updatedAt',
        direction: 'asc',
        page: 1,
      }),
    ).toEqual({ sort: 'updatedAt' });
  });

  it('keeps a direction the field does not start in', () => {
    expect(
      toListSearch({
        searchText: '',
        statuses: [],
        appliedOn: ANY_APPLIED_ON,
        sort: 'appliedOn',
        direction: 'asc',
        page: 1,
      }),
    ).toEqual({ direction: 'asc' });
  });

  it('gives a search that opens the same view', () => {
    const view = {
      searchText: '2024',
      statuses: ['interview', 'rejected'],
      appliedOn: { preset: null, from: NINE, to: TEN },
      sort: 'salary',
      direction: 'desc',
      page: 4,
    } as const;

    expect(viewOf(toListSearch(view))).toEqual(view);
  });
});

describe('isFilteredView', () => {
  it.each([
    { search: {}, isFiltered: false },
    { search: { sort: 'company', page: 2 }, isFiltered: false },
    { search: { q: 'google' }, isFiltered: true },
    { search: { status: 'offer' }, isFiltered: true },
    { search: { applied: 'last-7-days' }, isFiltered: true },
    { search: { appliedFrom: NINE_TEXT }, isFiltered: true },
    { search: { appliedTo: NINE_TEXT }, isFiltered: true },
  ])('is $isFiltered for $search', ({ search, isFiltered }) => {
    expect(isFilteredView(viewOf(search))).toBe(isFiltered);
  });
});

describe('countMoreFilters', () => {
  it.each([
    { search: { q: 'google', status: 'offer' }, count: 0 },
    { search: { applied: 'last-7-days' }, count: 1 },
    {
      search: {
        appliedFrom: NINE_TEXT,
        appliedTo: TEN_TEXT,
      },
      count: 1,
    },
  ])('is $count for $search', ({ search, count }) => {
    expect(countMoreFilters(viewOf(search))).toBe(count);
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
