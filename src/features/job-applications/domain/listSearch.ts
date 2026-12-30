import { z } from 'zod';

import {
  APPLIED_ON_PRESETS,
  toAppliedOnRange,
  toAppliedOnSearch,
  type AppliedOnRange,
  type AppliedOnSearch,
} from './appliedOnFilter.ts';
import type { Status } from './jobApplication.ts';
import {
  LAST_UPDATED_PRESETS,
  toLastUpdatedRange,
  toLastUpdatedSearch,
  type LastUpdatedRange,
  type LastUpdatedSearch,
} from './lastUpdatedFilter.ts';
import { SALARY_MAX } from './salary.ts';
import {
  ANY_SALARY,
  isSalaryRangeSet,
  toSalaryParams,
  toSalaryRange,
  type SalaryParams,
  type SalaryRange,
} from './salaryFilter.ts';
import { statusBadges, type StatusBadge } from './statusBadges.ts';
import { ANY_TIME, isTimeRangeSet } from './timeRangeFilter.ts';

const SORT_FIELDS = [
  'appliedOn',
  'company',
  'position',
  'status',
  'salary',
  'updatedAt',
] as const;

export type SortField = (typeof SORT_FIELDS)[number];

const SORT_DIRECTIONS = ['asc', 'desc'] as const;

export type SortDirection = (typeof SORT_DIRECTIONS)[number];

// Newest Applied On first; text from A, and salary and last updated from the
// lowest, so the stalest Job Applications, the ones to follow up on, lead.
export const startingDirections = {
  appliedOn: 'desc',
  company: 'asc',
  position: 'asc',
  status: 'asc',
  salary: 'asc',
  updatedAt: 'asc',
} satisfies Record<SortField, SortDirection>;

const DEFAULT_SORT = 'appliedOn' satisfies SortField;

export const FIRST_PAGE = 1;

// Each Status as the URL names it, a lowercase word people can read and type.
export const STATUS_SLUGS = [
  'applied',
  'interview',
  'offer',
  'accepted',
  'rejected',
  'withdrawn',
] as const;

export type StatusSlug = (typeof STATUS_SLUGS)[number];

// Between the slugs in the URL's one `status` value: `interview,offer`.
const STATUS_SEPARATOR = ',';

const statusCodes = {
  applied: 'APPLIED',
  interview: 'INTERVIEW',
  offer: 'OFFER',
  accepted: 'ACCEPTED',
  rejected: 'REJECTED',
  withdrawn: 'WITHDRAWN',
} satisfies Record<StatusSlug, Status>;

// The API's limit on a search.
export const SEARCH_MAX_LENGTH = 100;

// Which Job Applications the list shows, and how.
export type ListView = {
  // Part of a company or position; every Job Application when empty.
  searchText: string;
  // In lifecycle order, each once; every Status when empty.
  statuses: readonly StatusSlug[];
  appliedOn: AppliedOnRange;
  lastUpdated: LastUpdatedRange;
  salary: SalaryRange;
  // Only those with an important Note; every Job Application when false.
  hasImportantNote: boolean;
  sort: SortField;
  direction: SortDirection;
  page: number;
};

export const NO_FILTERS = {
  searchText: '',
  statuses: [],
  appliedOn: ANY_TIME,
  lastUpdated: ANY_TIME,
  salary: ANY_SALARY,
  hasImportantNote: false,
} satisfies Omit<ListView, 'sort' | 'direction' | 'page'>;

export function isFilteredView(view: ListView): boolean {
  return view.searchText !== '' || hasFiltersBesideSearch(view);
}

export function hasFiltersBesideSearch(view: ListView): boolean {
  return view.statuses.length > 0 || countMoreFilters(view) > 0;
}

export function countMoreFilters({
  appliedOn,
  lastUpdated,
  salary,
  hasImportantNote,
}: ListView): number {
  return [
    isTimeRangeSet(appliedOn),
    isTimeRangeSet(lastUpdated),
    isSalaryRangeSet(salary),
    hasImportantNote,
  ].filter(Boolean).length;
}

// The view as the URL holds it, each default left out.
export type ListSearch = AppliedOnSearch &
  LastUpdatedSearch &
  SalaryParams & {
    q?: string;
    // Status slugs joined by commas, `interview,offer`.
    status?: string;
    important?: true;
    sort?: SortField;
    direction?: SortDirection;
    page?: number;
  };

const salaryParamSchema = z
  .int()
  .min(0)
  .max(SALARY_MAX)
  .optional()
  .catch(undefined);

// The home route's search. Anything that isn't part of a view falls back to
// the default, and a default is left out, so the default view's URL is clean.
export const listSearchSchema = z
  .object({
    // The router reads a link's `?q=2024` as a number, `?q=true` as a boolean.
    q: z
      .union([z.string(), z.union([z.number(), z.boolean()]).transform(String)])
      .optional()
      .catch(undefined),
    status: z.string().optional().catch(undefined),
    applied: z.enum(APPLIED_ON_PRESETS).optional().catch(undefined),
    appliedFrom: z.string().optional().catch(undefined),
    appliedTo: z.string().optional().catch(undefined),
    updated: z.enum(LAST_UPDATED_PRESETS).optional().catch(undefined),
    updatedFrom: z.string().optional().catch(undefined),
    updatedTo: z.string().optional().catch(undefined),
    salaryMin: salaryParamSchema,
    salaryMax: salaryParamSchema,
    important: z.literal(true).optional().catch(undefined),
    sort: z.enum(SORT_FIELDS).optional().catch(undefined),
    direction: z.enum(SORT_DIRECTIONS).optional().catch(undefined),
    page: z.int().min(FIRST_PAGE).optional().catch(undefined),
  })
  .transform((search) => toListSearch(toListView(search)));

export function toListView({
  q = '',
  status,
  important,
  sort = DEFAULT_SORT,
  direction,
  page = FIRST_PAGE,
  ...rangeSearch
}: ListSearch): ListView {
  return {
    searchText: toSearchText(q),
    statuses: toStatusSlugs(status),
    appliedOn: toAppliedOnRange(rangeSearch),
    lastUpdated: toLastUpdatedRange(rangeSearch),
    salary: toSalaryRange(rangeSearch),
    hasImportantNote: important === true,
    sort,
    direction: direction ?? startingDirections[sort],
    page,
  };
}

// Counts code points, as the API does, so a cut never splits an emoji. The
// second trim takes out a space the cut leaves at the end.
export function toSearchText(text: string): string {
  return [...text.trim()].slice(0, SEARCH_MAX_LENGTH).join('').trimEnd();
}

// Each default is `undefined` rather than missing: the router lays the search
// over the one it was given, so only `undefined` takes a stale value out.
export function toListSearch({
  searchText,
  statuses,
  appliedOn,
  lastUpdated,
  salary,
  hasImportantNote,
  sort,
  direction,
  page,
}: ListView): ListSearch {
  return {
    q: searchText === '' ? undefined : searchText,
    status: statuses.length === 0 ? undefined : statuses.join(STATUS_SEPARATOR),
    ...toAppliedOnSearch(appliedOn),
    ...toLastUpdatedSearch(lastUpdated),
    ...toSalaryParams(salary),
    important: hasImportantNote ? true : undefined,
    sort: sort === DEFAULT_SORT ? undefined : sort,
    direction: direction === startingDirections[sort] ? undefined : direction,
    page: page === FIRST_PAGE ? undefined : page,
  };
}

// The same for two views that show the same list.
export function toViewKey(view: ListView): string {
  return JSON.stringify(toListSearch(view));
}

// The slugs a `status` value holds, in lifecycle order and each once, so a
// view has one URL; an unknown slug drops out and the rest stay.
function toStatusSlugs(status: string | undefined): StatusSlug[] {
  const parts = status?.split(STATUS_SEPARATOR) ?? [];
  return STATUS_SLUGS.filter((slug) => parts.includes(slug));
}

export function toStatusCode(slug: StatusSlug): Status {
  return statusCodes[slug];
}

// The glossary's name, tone and icon, as every screen shows them.
export function toStatusBadge(slug: StatusSlug): StatusBadge {
  return statusBadges[toStatusCode(slug)];
}

export function toStatusName(slug: StatusSlug): string {
  return toStatusBadge(slug).label;
}
