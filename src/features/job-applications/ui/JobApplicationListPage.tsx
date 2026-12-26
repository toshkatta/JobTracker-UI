import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';

import { getLoadFailureReason } from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { AppliedFilters } from '@/shared/ui/AppliedFilters.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { FilteredContent } from '@/shared/ui/FilteredContent.tsx';
import { Plus } from '@/shared/ui/icons.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { PageTitle } from '@/shared/ui/PageTitle.tsx';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';

import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import {
  FIRST_PAGE,
  isFilteredView,
  NO_FILTERS,
  startingDirections,
  toListSearch,
  toStatusBadge,
  type ListView,
} from '../domain/listSearch.ts';
import { CreateJobApplicationModal } from './CreateJobApplicationModal.tsx';
import { JobApplicationList } from './JobApplicationList.tsx';
import { JobApplicationListSkeleton } from './JobApplicationListSkeleton.tsx';
import { NoJobApplications } from './NoJobApplications.tsx';
import { NoMatchingJobApplications } from './NoMatchingJobApplications.tsx';
import { SearchFilter } from './SearchFilter.tsx';
import { SortControl } from './SortControl.tsx';
import { StatusFilter } from './StatusFilter.tsx';
import { useSearchDraft } from './useSearchDraft.ts';

const PAGE_TITLE = 'Job applications';

type JobApplicationListPageProps = {
  view: ListView;
};

export function JobApplicationListPage({ view }: JobApplicationListPageProps) {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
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
  const isFiltered = isFilteredView(view);
  const hasNoJobApplications = isEmpty && !isFiltered;
  const hasNoMatches = isEmpty && isFiltered;
  const cards = data?.content ?? [];
  const listSearch = useMemo(() => toListSearch(view), [view]);
  const isLoadingFirstCards =
    shownError === undefined && answer === undefined && cards.length === 0;

  const searchDraft = useSearchDraft({
    view,
    onSearch: ({ view: nextView, shouldReplace }) => {
      void navigate({
        to: '/',
        search: toListSearch(nextView),
        viewTransition: true,
        replace: shouldReplace,
      });
    },
  });

  function showView(nextView: ListView) {
    void navigate({
      to: '/',
      search: toListSearch(searchDraft.addDraftToView(nextView)),
    });
  }

  // A new sort starts over at page 1.
  function showFirstPage(changes: Partial<ListView>) {
    showView({ ...view, ...changes, page: FIRST_PAGE });
  }

  // So does a new filter, and the applied-filters line and the content under
  // it animate to their new places.
  function showStatuses(statuses: ListView['statuses']) {
    void navigate({
      to: '/',
      search: toListSearch(
        searchDraft.addDraftToView({ ...view, statuses, page: FIRST_PAGE }),
      ),
      viewTransition: true,
    });
  }

  function clearFilters() {
    searchDraft.changeDraft('');
    void navigate({
      to: '/',
      search: toListSearch({ ...view, ...NO_FILTERS, page: FIRST_PAGE }),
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
        action={
          // The empty state offers its own.
          !hasNoJobApplications && (
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setIsCreating(true)}
            >
              New job application
            </Button>
          )
        }
      />
      {!hasNoJobApplications && (
        <Toolbar>
          <SearchFilter
            text={searchDraft.draft}
            onChange={searchDraft.changeDraft}
            onEnter={searchDraft.applyDraft}
            onClear={searchDraft.clearDraft}
            onLeave={searchDraft.endBurstOnNextChange}
          />
          <StatusFilter
            ref={statusFilterRef}
            statuses={view.statuses}
            onChange={showStatuses}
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
      {/* The search shows in its own box, so only Statuses open the line. */}
      {view.statuses.length > 0 && (
        <AppliedFilters
          groups={[
            {
              name: 'Status',
              pills: view.statuses.map((status) => ({
                ...toStatusBadge(status),
                onRemove: () => {
                  showStatuses(
                    view.statuses.filter((chosen) => chosen !== status),
                  );
                },
              })),
            },
          ]}
          onClear={clearFilters}
          focusTargetWhenEmpty={statusFilterRef}
        />
      )}
      <FilteredContent>
        {isLoadingFirstCards && <JobApplicationListSkeleton />}
        {data === undefined && shownError !== undefined && (
          <RequestLoadError
            reason={getLoadFailureReason(shownError)}
            failedMessage="Couldn't load your job applications."
            onRetry={retryList}
            isRetrying={isFetching}
          />
        )}
        {hasNoJobApplications && (
          <NoJobApplications onCreate={() => setIsCreating(true)} />
        )}
        {hasNoMatches && (
          <NoMatchingJobApplications onClearFilters={clearFilters} />
        )}
        {cards.length > 0 && (
          <JobApplicationList
            jobApplications={cards}
            isReloading={isPlaceholderData}
            listSearch={listSearch}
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
      <CreateJobApplicationModal
        isOpen={isCreating}
        onRequestClose={() => setIsCreating(false)}
        listSearch={listSearch}
      />
    </PageContent>
  );
}

function describeCount(count: number) {
  return count === 1 ? '1 job application' : `${count} job applications`;
}
