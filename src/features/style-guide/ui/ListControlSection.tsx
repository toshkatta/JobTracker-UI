import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { ArrowDownWideNarrow } from '@/shared/ui/icons.ts';
import { MoreFiltersButton } from '@/shared/ui/MoreFiltersButton.tsx';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';

import { AppliedFiltersDemo } from './AppliedFiltersDemo.tsx';

import styles from './StyleGuidePage.module.css';

const SIZES = [
  { value: 'small', text: 'Small' },
  { value: 'medium', text: 'Medium' },
  { value: 'large', text: 'Large' },
] as const;

const DEMO_PAGE_COUNT = 5;

export function ListControlSection() {
  const [page, setPage] = useState(1);

  return (
    <section className={styles.section} aria-labelledby="list-controls">
      <h2 id="list-controls">List controls</h2>
      <h3>Toolbar of control groups</h3>
      <p className={styles.label}>
        A field with its icon-only buttons lined up beside its control; the
        groups wrap on narrow screens. "More filters" comes last, with a count
        once any of its filters are set.
      </p>
      <Toolbar>
        <ControlGroup
          field={
            <Select
              label="Size"
              options={SIZES}
              value="medium"
              onChange={() => {}}
            />
          }
        />
        <ControlGroup
          field={
            <Select
              label="Order"
              options={SIZES}
              value={null}
              placeholder="Any order"
              onChange={() => {}}
            />
          }
          actions={<Button icon={ArrowDownWideNarrow} label="Sort ascending" />}
        />
        <MoreFiltersButton count={0} onClick={() => {}} />
        <MoreFiltersButton count={2} onClick={() => {}} />
      </Toolbar>
      <AppliedFiltersDemo />
      <h3>Pagination</h3>
      <p className={styles.label}>
        First and previous are disabled on the first page; next and last on the
        last.
      </p>
      <Pagination
        label="Demo pages"
        page={page}
        pageCount={DEMO_PAGE_COUNT}
        onPageChange={setPage}
      />
    </section>
  );
}
