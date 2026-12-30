import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';

import { getLoadFailureReason } from '@/shared/api/requestFailure.ts';
import { useShownLoadError } from '@/shared/api/useShownLoadError.ts';
import { Button } from '@/shared/ui/Button.tsx';
import { FilteredContent } from '@/shared/ui/FilteredContent.tsx';
import { Plus } from '@/shared/ui/icons.ts';
import { MoreFiltersButton } from '@/shared/ui/MoreFiltersButton.tsx';
import { isModalOnScreen, isPopupOnScreen } from '@/shared/ui/onScreen.ts';
import { PageContent } from '@/shared/ui/PageContent.tsx';
import { PageTitle } from '@/shared/ui/PageTitle.tsx';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { RequestLoadError } from '@/shared/ui/RequestLoadError.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';
import { ToolbarRow } from '@/shared/ui/ToolbarRow.tsx';

import { useIdsOfJobApplicationsBeingDeleted } from '../api/jobApplicationMutations.ts';
import { jobApplicationQueries } from '../api/jobApplicationQueries.ts';
import { leaveOutOfListPage } from '../domain/listPage.ts';
import {
  countMoreFilters,
  FIRST_PAGE,
  isFilteredView,
  NO_FILTERS,
  startingDirections,
  toListSearch,
  type ListView,
} from '../domain/listSearch.ts';
import { AppliedListFilters } from './AppliedListFilters.tsx';
import { CreateJobApplicationModal } from './CreateJobApplicationModal.tsx';
import { JobApplicationList } from './JobApplicationList.tsx';
import { JobApplicationListSkeleton } from './JobApplicationListSkeleton.tsx';
import { MoreFiltersModal } from './MoreFiltersModal.tsx';
import { NoJobApplications } from './NoJobApplications.tsx';
import { NoMatchingJobApplications } from './NoMatchingJobApplications.tsx';
import { SearchFilter } from './SearchFilter.tsx';
import { SortControl } from './SortControl.tsx';
import { StatusFilter } from './StatusFilter.tsx';
import { useCreateFormState } from './useCreateFormState.ts';
import { useSearchDraft } from './useSearchDraft.ts';

const PAGE_TITLE = 'Job applications';

type JobApplicationListPageProps = {
  view: ListView;
};

export function JobApplicationListPage({ view }: JobApplicationListPageProps) {
  const navigate = useNavigate();
  const createFormState = useCreateFormState();
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const statusFilterRef = useRef<HTMLButtonElement>(null);
  const moreFiltersRef = useRef<HTMLButtonElement>(null);
  // The previous view's cards stay, dimmed, until this one's arrive. If this one
  // fails, its error state replaces them: they belong to another view.
  const {
    data: loadedPage,
    error,
    isFetching,
    isPlaceholderData,
    refetch,
  } = useQuery({
    ...jobApplicationQueries.list(view),
    // A new function each render, or the Query library keeps its first result and
    // a Job Application deleted meanwhile shows again.
    placeholderData: (previousPage) => previousPage,
  });
  const idsBeingDeleted = useIdsOfJobApplicationsBeingDeleted();
  const data = useMemo(
    () =>
      loadedPage &&
      leaveOutOfListPage({ listPage: loadedPage, ids: idsBeingDeleted }),
    [loadedPage, idsBeingDeleted],
  );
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
        // The User may have opened something since typing, and the animation
        // would draw the list over it.
        viewTransition: !isModalOnScreen() && !isPopupOnScreen(),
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

  // A changed filter starts over at page 1 too. The list animates to it, unless
  // a modal is still closing: the cards would be drawn over it.
  function showFiltered(filters: Partial<ListView>) {
    void navigate({
      to: '/',
      search: toListSearch(
        searchDraft.addDraftToView({ ...view, ...filters, page: FIRST_PAGE }),
      ),
      viewTransition: !isModalOnScreen(),
    });
  }

  function applyMoreFilters(filters: Partial<ListView>) {
    setIsFiltersModalOpen(false);
    showFiltered(filters);
  }

  function clearFilters() {
    searchDraft.changeDraft('');
    void navigate({
      to: '/',
      search: toListSearch({ ...view, ...NO_FILTERS, page: FIRST_PAGE }),
      viewTransition: !isModalOnScreen(),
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
              onClick={createFormState.open}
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
          <ToolbarRow>
            <StatusFilter
              ref={statusFilterRef}
              statuses={view.statuses}
              onChange={(statuses) => {
                showFiltered({ statuses });
              }}
            />
            <MoreFiltersButton
              ref={moreFiltersRef}
              count={countMoreFilters(view)}
              onClick={() => setIsFiltersModalOpen(true)}
            />
          </ToolbarRow>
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
      <AppliedListFilters
        view={view}
        onChange={showFiltered}
        onClear={clearFilters}
        statusFilterRef={statusFilterRef}
        moreFiltersRef={moreFiltersRef}
      />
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
          <NoJobApplications onCreate={createFormState.open} />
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
        form={createFormState}
        listSearch={listSearch}
      />
      <MoreFiltersModal
        isOpen={isFiltersModalOpen}
        view={view}
        onApply={applyMoreFilters}
        onRequestClose={() => setIsFiltersModalOpen(false)}
      />
    </PageContent>
  );
}

function describeCount(count: number) {
  return count === 1 ? '1 job application' : `${count} job applications`;
}
