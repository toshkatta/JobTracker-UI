import { useState } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { ArrowDownWideNarrow } from '@/shared/ui/icons.ts';
import { MoreFiltersButton } from '@/shared/ui/MoreFiltersButton.tsx';
import { Pagination } from '@/shared/ui/Pagination.tsx';
import { Select } from '@/shared/ui/Select.tsx';
import { Toolbar } from '@/shared/ui/Toolbar.tsx';
import { ToolbarRow } from '@/shared/ui/ToolbarRow.tsx';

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
        The filters come first, ending with "More filters". The field that sorts
        comes last, with its icon-only button beside it. On a phone each field
        fills a row, which "More filters" shares with the field before it.
      </p>
      <Toolbar>
        <ToolbarRow>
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
          <MoreFiltersButton count={0} onClick={() => {}} />
        </ToolbarRow>
        <ControlGroup
          field={
            <Select
              label="Sort by"
              options={SIZES}
              value={null}
              placeholder="Any order"
              onChange={() => {}}
            />
          }
          actions={
            <Button
              icon={ArrowDownWideNarrow}
              label="Sort ascending"
              isFieldHeight
            />
          }
        />
      </Toolbar>
      <p className={styles.label}>
        "More filters" with filters set, as wide as without.
      </p>
      <div className={styles.row}>
        <MoreFiltersButton count={2} onClick={() => {}} />
      </div>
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
