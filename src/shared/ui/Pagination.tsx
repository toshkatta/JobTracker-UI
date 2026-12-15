import { Button } from './Button.tsx';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from './icons.ts';

import styles from './Pagination.module.css';

type PaginationProps = {
  // Names the navigation landmark.
  label: string;
  // Counted from 1.
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

const FIRST_PAGE = 1;

export function Pagination({
  label,
  page,
  pageCount,
  onPageChange,
}: PaginationProps) {
  const isFirst = page <= FIRST_PAGE;
  const isLast = page >= pageCount;

  return (
    <nav aria-label={label} className={styles.pagination}>
      <Button
        variant="ghost"
        icon={ChevronsLeft}
        label="First page"
        disabled={isFirst}
        onClick={() => {
          onPageChange(FIRST_PAGE);
        }}
      />
      <Button
        variant="ghost"
        icon={ChevronLeft}
        label="Previous page"
        disabled={isFirst}
        onClick={() => {
          onPageChange(page - 1);
        }}
      />
      <p className={styles.position}>
        Page {page} of {pageCount}
      </p>
      <Button
        variant="ghost"
        icon={ChevronRight}
        label="Next page"
        disabled={isLast}
        onClick={() => {
          onPageChange(page + 1);
        }}
      />
      <Button
        variant="ghost"
        icon={ChevronsRight}
        label="Last page"
        disabled={isLast}
        onClick={() => {
          onPageChange(pageCount);
        }}
      />
    </nav>
  );
}
