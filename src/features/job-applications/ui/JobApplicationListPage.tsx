import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from '@tanstack/react-router';
import { useRef } from 'react';

import { getLoadFailureReason } from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { AppliedFilters } from '@/shared/ui/AppliedFilters.tsx';
import { FilteredContent } from '@/shared/ui/FilteredContent.tsx';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { PageTitle } from '@/shared/ui/PageTitle.tsx';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';

import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import {
  FIRST_PAGE,
  startingDirections,
  toListSearch,
  toStatusCode,
  type ListView,
} from '../domain/listSearch.ts';
import { statusBadges } from '../domain/statusBadges.ts';
import { JobApplicationList } from './JobApplicationList.tsx';
import { JobApplicationListSkeleton } from './JobApplicationListSkeleton.tsx';
import { JobApplicationLoadError } from './JobApplicationLoadError.tsx';
import { NoJobApplications } from './NoJobApplications.tsx';
import { NoMatchingJobApplications } from './NoMatchingJobApplications.tsx';
import { SortControl } from './SortControl.tsx';
import { StatusFilter } from './StatusFilter.tsx';

const PAGE_TITLE = 'Job applications';

type JobApplicationListPageProps = {
  view: ListView;
};

export function JobApplicationListPage({ view }: JobApplicationListPageProps) {
  const navigate = useNavigate();
  const statusFilterRef = useRef<HTMLButtonElement>(null);
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    ...jobApplicationQueries.list(view),
    // The previous view's cards stay, dimmed, until this one's arrive. If this
    // one fails, its error state replaces them: they belong to another view.
    placeholderData: keepPreviousData,
  });
  const { shownError, keepErrorWhileRetrying } = useShownLoadError({
    error,
    isFetching,
  });
  // Only this view's own answer can say it is empty or out of range.
  const answer = isPlaceholderData ? undefined : data;
  const totalPages = data?.page.totalPages ?? 0;
  // With no results the API counts 0 pages, and the page asked for stays.
  const isPastLastPage =
    answer !== undefined && totalPages > 0 && view.page > totalPages;
  const isEmpty = answer?.page.totalElements === 0;
  const hasNoJobApplications = isEmpty && view.status === undefined;
  const hasNoMatches = isEmpty && view.status !== undefined;
  const cards = data?.content ?? [];
  const isLoadingFirstCards =
    shownError === undefined && answer === undefined && cards.length === 0;

  function showView(nextView: ListView) {
    void navigate({ to: '/', search: toListSearch(nextView) });
  }

  // A new sort starts over at page 1.
  function showFirstPage(changes: Partial<ListView>) {
    showView({ ...view, ...changes, page: FIRST_PAGE });
  }

  // So does a new filter, and the applied-filters line and the content under
  // it animate to their new places.
  function showFilteredView(changes: Partial<ListView>) {
    void navigate({
      to: '/',
      search: toListSearch({ ...view, ...changes, page: FIRST_PAGE }),
      viewTransition: true,
    });
  }

  function retryList() {
    keepErrorWhileRetrying();
    void refetch();
  }

  if (isPastLastPage) {
    // In place of the link, so back skips it; a silent correction, no toast.
    return (
      <Navigate
        to="/"
        search={toListSearch({ ...view, page: totalPages })}
        replace
      />
    );
  }
  return (
    <PageContent>
      <PageTitle
        title={PAGE_TITLE}
        note={
          data !== undefined && data.page.totalElements > 0
            ? describeCount(data.page.totalElements)
            : undefined
        }
        isNoteReloading={isPlaceholderData}
      />
      {!hasNoJobApplications && (
        <Toolbar>
          <StatusFilter
            ref={statusFilterRef}
            status={view.status}
            onChange={(status) => {
              showFilteredView({ status });
            }}
          />
          <SortControl
            sort={view.sort}
            direction={view.direction}
            onSortChange={(sort) => {
              showFirstPage({ sort, direction: startingDirections[sort] });
            }}
            onDirectionChange={(direction) => {
              showFirstPage({ direction });
            }}
          />
        </Toolbar>
      )}
      {view.status !== undefined && (
        <AppliedFilters
          groups={[
            {
              name: 'Status',
              pills: [
                {
                  ...statusBadges[toStatusCode(view.status)],
                  onRemove: () => {
                    showFilteredView({ status: undefined });
                  },
                },
              ],
            },
          ]}
          onClear={() => {
            showFilteredView({ status: undefined });
          }}
          focusTargetWhenEmpty={statusFilterRef}
        />
      )}
      <FilteredContent>
        {isLoadingFirstCards && <JobApplicationListSkeleton />}
        {data === undefined && shownError !== undefined && (
          <JobApplicationLoadError
            reason={getLoadFailureReason(shownError)}
            failedMessage="Couldn't load your job applications."
            onRetry={retryList}
            isRetrying={isFetching}
          />
        )}
        {hasNoJobApplications && <NoJobApplications />}
        {hasNoMatches && view.status !== undefined && (
          <NoMatchingJobApplications
            status={view.status}
            onClearFilter={() => {
              showFilteredView({ status: undefined });
            }}
          />
        )}
        {cards.length > 0 && (
          <JobApplicationList
            jobApplications={cards}
            isReloading={isPlaceholderData}
            listSearch={toListSearch(view)}
          />
        )}
        {totalPages > 1 && (
          <Pagination
            label="Pages"
            page={view.page}
            pageCount={totalPages}
            onPageChange={(page) => {
              showView({ ...view, page });
            }}
          />
        )}
      </FilteredContent>
    </PageContent>
  );
}

function describeCount(count: number) {
  return count === 1 ? '1 job application' : `${count} job applications`;
}
