import type { components } from '@/shared/api/schema.d.ts';

export type ListPage =
  components['schemas']['PagedModelJobApplicationResponse'];

type LeaveOutOptions = {
  listPage: ListPage;
  ids: (string | undefined)[];
};

// The page as it is without these Job Applications. Those it doesn't hold don't
// count: the API may have left them out of its numbers already.
export function leaveOutOfListPage({
  listPage,
  ids,
}: LeaveOutOptions): ListPage {
  const content = listPage.content.filter(({ id }) => !ids.includes(id));
  const leftOutCount = listPage.content.length - content.length;
  if (leftOutCount === 0) {
    return listPage;
  }
  const { page } = listPage;
  const totalElements = page.totalElements - leftOutCount;
  return {
    content,
    page: {
      ...page,
      totalElements,
      totalPages: Math.ceil(totalElements / page.size),
    },
  };
}
