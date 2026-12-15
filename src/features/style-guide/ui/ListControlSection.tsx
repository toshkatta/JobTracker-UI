import { useState } from 'react';

import { AppliedFilters } from '@/shared/ui/AppliedFilters.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { ArrowDownWideNarrow } from '@/shared/ui/icons.ts';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';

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
        groups wrap on narrow screens.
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
          actions={
            <Button
              variant="ghost"
              icon={ArrowDownWideNarrow}
              label="Sort ascending"
            />
          }
        />
      </Toolbar>
      <h3>Applied filters</h3>
      <p className={styles.label}>
        A line under the controls naming each filter in force, ending with the
        action that clears them.
      </p>
      <AppliedFilters
        filters={[
          { name: 'Size', value: 'Medium' },
          { name: 'Colour', value: 'Pine' },
        ]}
        onClear={() => {}}
      />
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
