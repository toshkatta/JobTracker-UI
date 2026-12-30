import { describe, expect, it } from 'vitest';

import {
  countMoreFilters,
  isFilteredView,
  listSearchSchema,
  toListSearch,
  toListView,
  toStatusCode,
  toStatusName,
  toViewKey,
} from './listSearch.ts';
import { ANY_SALARY } from './salaryFilter.ts';
import { ANY_TIME } from './timeRangeFilter.ts';

// The view a link opens: its search read by the route, then filled in.
function viewOf(search: Record<string, unknown>) {
  return toListView(listSearchSchema.parse(search));
}

const NINE_TEXT = '2026-12-01T09:00Z';
const TEN_TEXT = '2026-12-01T10:00Z';
const NINE = new Date(NINE_TEXT);
const TEN = new Date(TEN_TEXT);

// The largest salary the API stores.
const LARGEST_SALARY = 2_147_483_647;

const DEFAULT_VIEW = {
  searchText: '',
  statuses: [],
  appliedOn: ANY_TIME,
  lastUpdated: ANY_TIME,
  salary: ANY_SALARY,
  hasImportantNote: false,
  sort: 'appliedOn',
  direction: 'desc',
  page: 1,
} as const;

describe('the view a link opens', () => {
  it('is the default view for an empty search: no filters, newest Applied On first, page 1', () => {
    expect(viewOf({})).toEqual(DEFAULT_VIEW);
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

  describe.each([
    {
      name: 'Applied On',
      field: 'appliedOn',
      params: { preset: 'applied', from: 'appliedFrom', to: 'appliedTo' },
      presets: ['last-7-days', 'last-30-days', 'last-3-months'],
      unknownPresets: ['last-2-days', 'LAST-7-DAYS', 'over-1-week', '', 7],
    },
    {
      name: 'Last Updated',
      field: 'lastUpdated',
      params: { preset: 'updated', from: 'updatedFrom', to: 'updatedTo' },
      presets: ['over-1-week', 'over-2-weeks', 'over-1-month'],
      unknownPresets: ['over-3-weeks', 'OVER-1-WEEK', 'last-7-days', '', 7],
    },
  ] as const)(
    'its $name range',
    ({ field, params, presets, unknownPresets }) => {
      it.each(presets)('keeps the preset %s', (preset) => {
        expect(viewOf({ [params.preset]: preset })[field]).toEqual({
          preset,
          from: null,
          to: null,
        });
      });

      it.each(unknownPresets)(
        'drops a preset of %j, which is none',
        (preset) => {
          expect(viewOf({ [params.preset]: preset })[field]).toEqual(ANY_TIME);
        },
      );

      it.each([
        {
          ends: 'both ends',
          search: { [params.from]: NINE_TEXT, [params.to]: TEN_TEXT },
          from: NINE,
          to: TEN,
        },
        {
          ends: 'equal ends',
          search: { [params.from]: NINE_TEXT, [params.to]: NINE_TEXT },
          from: NINE,
          to: NINE,
        },
        {
          ends: 'only a start',
          search: { [params.from]: NINE_TEXT },
          from: NINE,
          to: null,
        },
        {
          ends: 'only an end',
          search: { [params.to]: TEN_TEXT },
          from: null,
          to: TEN,
        },
      ])('keeps a range with $ends', ({ search, from, to }) => {
        expect(viewOf(search)[field]).toEqual({ preset: null, from, to });
      });

      it.each([
        '2026-12-01',
        '2026-12-01T09:00:00Z',
        '2026-02-30T09:00Z',
        2026,
      ])(
        'drops an end of %j, which is not a UTC minute, and keeps the other',
        (malformed) => {
          expect(
            viewOf({ [params.from]: malformed, [params.to]: TEN_TEXT })[field],
          ).toEqual({ preset: null, from: null, to: TEN });
          expect(
            viewOf({ [params.from]: NINE_TEXT, [params.to]: malformed })[field],
          ).toEqual({ preset: null, from: NINE, to: null });
        },
      );

      it('drops both ends of a range that starts after its end', () => {
        expect(
          viewOf({ [params.from]: TEN_TEXT, [params.to]: NINE_TEXT })[field],
        ).toEqual(ANY_TIME);
      });

      it('keeps the preset of a link that has dates too, and writes only that', () => {
        const search = {
          [params.preset]: presets[0],
          [params.from]: NINE_TEXT,
          [params.to]: TEN_TEXT,
        };

        expect(viewOf(search)[field]).toEqual({
          preset: presets[0],
          from: null,
          to: null,
        });
        expect(listSearchSchema.parse(search)).toEqual({
          [params.preset]: presets[0],
        });
      });

      it('keeps the dates of a link whose preset is unknown', () => {
        expect(
          viewOf({ [params.preset]: 'yesterday', [params.from]: NINE_TEXT })[
            field
          ],
        ).toEqual({ preset: null, from: NINE, to: null });
      });
    },
  );

  it.each([
    {
      ends: 'both ends',
      search: { salaryMin: 60_000, salaryMax: 80_000 },
      salary: { min: 60_000, max: 80_000 },
    },
    {
      ends: 'equal ends',
      search: { salaryMin: 60_000, salaryMax: 60_000 },
      salary: { min: 60_000, max: 60_000 },
    },
    {
      ends: 'only a minimum, of 0',
      search: { salaryMin: 0 },
      salary: { min: 0, max: null },
    },
    {
      ends: 'only a maximum, of 0',
      search: { salaryMax: 0 },
      salary: { min: null, max: 0 },
    },
    {
      ends: 'the largest salary at both ends',
      search: { salaryMin: LARGEST_SALARY, salaryMax: LARGEST_SALARY },
      salary: { min: LARGEST_SALARY, max: LARGEST_SALARY },
    },
  ])('keeps a salary range with $ends', ({ search, salary }) => {
    expect(viewOf(search).salary).toEqual(salary);
    expect(listSearchSchema.parse(search)).toEqual(search);
  });

  it.each([-1, 1.5, 'abc', '', '60000', true, LARGEST_SALARY + 1])(
    'drops a salary of %j, which is none, and keeps the other end',
    (malformed) => {
      expect(
        viewOf({ salaryMin: malformed, salaryMax: 80_000 }).salary,
      ).toEqual({ min: null, max: 80_000 });
      expect(
        viewOf({ salaryMin: 60_000, salaryMax: malformed }).salary,
      ).toEqual({ min: 60_000, max: null });
    },
  );

  it('drops both ends of a salary range whose minimum is above its maximum', () => {
    const search = { salaryMin: 60_001, salaryMax: 60_000 };

    expect(viewOf(search).salary).toEqual(ANY_SALARY);
    expect(listSearchSchema.parse(search)).toEqual({});
  });

  it('keeps only those with an important Note for an important of true', () => {
    expect(viewOf({ important: true }).hasImportantNote).toBe(true);
    expect(listSearchSchema.parse({ important: true })).toEqual({
      important: true,
    });
  });

  // The router reads `?important=true` as a boolean, `?important=1` as a number.
  it.each([false, 'true', 'yes', '', 1, null])(
    'drops an important of %j, which is not true',
    (important) => {
      expect(viewOf({ important }).hasImportantNote).toBe(false);
      expect(listSearchSchema.parse({ important })).toEqual({});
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
    expect(toListSearch(DEFAULT_VIEW)).toEqual({});
  });

  it('keeps a Status filter and a page past the first', () => {
    expect(
      toListSearch({ ...DEFAULT_VIEW, statuses: ['offer'], page: 2 }),
    ).toEqual({ status: 'offer', page: 2 });
  });

  it('joins several Statuses with commas', () => {
    expect(
      toListSearch({ ...DEFAULT_VIEW, statuses: ['interview', 'offer'] }),
    ).toEqual({ status: 'interview,offer' });
  });

  it('leaves out the direction a field starts in', () => {
    expect(
      toListSearch({ ...DEFAULT_VIEW, sort: 'updatedAt', direction: 'asc' }),
    ).toEqual({ sort: 'updatedAt' });
  });

  it('keeps a direction the field does not start in', () => {
    expect(toListSearch({ ...DEFAULT_VIEW, direction: 'asc' })).toEqual({
      direction: 'asc',
    });
  });

  it('gives a search that opens the same view', () => {
    const view = {
      searchText: '2024',
      statuses: ['interview', 'rejected'],
      appliedOn: { preset: null, from: NINE, to: TEN },
      lastUpdated: { preset: 'over-2-weeks', from: null, to: null },
      salary: { min: 0, max: 80_000 },
      hasImportantNote: true,
      sort: 'salary',
      direction: 'desc',
      page: 4,
    } as const;

    expect(viewOf(toListSearch(view))).toEqual(view);
  });
});

describe('toViewKey', () => {
  it('is the same for a view read again from its URL, and differs for another page', () => {
    const search = { q: 'google', status: 'offer', page: 2 };

    expect(toViewKey(viewOf(search))).toBe(toViewKey(viewOf(search)));
    expect(toViewKey(viewOf(search))).not.toBe(
      toViewKey(viewOf({ ...search, page: 3 })),
    );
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
    { search: { updated: 'over-1-week' }, isFiltered: true },
    { search: { updatedFrom: NINE_TEXT }, isFiltered: true },
    { search: { updatedTo: NINE_TEXT }, isFiltered: true },
    { search: { salaryMin: 0 }, isFiltered: true },
    { search: { salaryMax: 0 }, isFiltered: true },
    { search: { important: true }, isFiltered: true },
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
    { search: { updated: 'over-1-week' }, count: 1 },
    { search: { updatedFrom: NINE_TEXT, updatedTo: TEN_TEXT }, count: 1 },
    { search: { applied: 'last-7-days', updatedTo: TEN_TEXT }, count: 2 },
    { search: { salaryMin: 0 }, count: 1 },
    { search: { salaryMin: 60_000, salaryMax: 80_000 }, count: 1 },
    {
      search: {
        applied: 'last-7-days',
        updated: 'over-1-week',
        salaryMax: 80_000,
      },
      count: 3,
    },
    { search: { important: true }, count: 1 },
    { search: { salaryMin: 0, important: true }, count: 2 },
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
