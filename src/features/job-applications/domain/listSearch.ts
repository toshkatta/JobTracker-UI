import { z } from 'zod';

import type { Status } from './jobApplication.ts';
import { statusBadges, type StatusBadge } from './statusBadges.ts';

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

// The modal open over the list, a place in the app, so back closes it and a
// reload reopens it: `new` is the create form.
const LIST_DIALOGS = ['new'] as const;

export type ListDialog = (typeof LIST_DIALOGS)[number];

// Which Job Applications the list shows, and how.
export type ListView = {
  // In lifecycle order, each once; every Status when empty.
  statuses: readonly StatusSlug[];
  sort: SortField;
  direction: SortDirection;
  page: number;
};

// The view as the URL holds it, each default left out.
export type ListSearch = {
  // Status slugs joined by commas, `interview,offer`.
  status?: string;
  sort?: SortField;
  direction?: SortDirection;
  page?: number;
};

// The home route's search. Anything that isn't part of a view falls back to
// the default, and a default is left out, so the default view's URL is clean.
export const listSearchSchema = z
  .object({
    status: z.string().optional().catch(undefined),
    sort: z.enum(SORT_FIELDS).optional().catch(undefined),
    direction: z.enum(SORT_DIRECTIONS).optional().catch(undefined),
    page: z.int().min(FIRST_PAGE).optional().catch(undefined),
    dialog: z.enum(LIST_DIALOGS).optional().catch(undefined),
  })
  .transform(({ dialog, ...search }) => ({
    ...toListSearch(toListView(search)),
    dialog,
  }));

export function toListView({
  status,
  sort = DEFAULT_SORT,
  direction,
  page = FIRST_PAGE,
}: ListSearch): ListView {
  return {
    statuses: toStatusSlugs(status),
    sort,
    direction: direction ?? startingDirections[sort],
    page,
  };
}

// Each default is `undefined` rather than missing: the router lays the search
// over the one it was given, so only `undefined` takes a stale value out.
export function toListSearch({
  statuses,
  sort,
  direction,
  page,
}: ListView): ListSearch {
  return {
    status: statuses.length === 0 ? undefined : statuses.join(STATUS_SEPARATOR),
    sort: sort === DEFAULT_SORT ? undefined : sort,
    direction: direction === startingDirections[sort] ? undefined : direction,
    page: page === FIRST_PAGE ? undefined : page,
  };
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
