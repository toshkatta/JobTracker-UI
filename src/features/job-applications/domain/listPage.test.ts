import { describe, expect, it } from 'vitest';

import { leaveOutOfListPage, type ListPage } from './listPage.ts';

const ACME = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a01',
  company: 'Acme',
  position: 'Backend Developer',
  status: 'INTERVIEW',
  salary: null,
  appliedOn: '2026-12-02T12:00:00Z',
  createdAt: '2026-12-02T12:05:00Z',
  updatedAt: '2026-12-09T12:30:00Z',
  hasImportantNote: false,
} satisfies ListPage['content'][number];
const GLOBEX = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
};
const INITECH_ID = '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a03';

const SECOND_PAGE: ListPage = {
  content: [ACME, GLOBEX],
  page: { size: 12, number: 1, totalElements: 14, totalPages: 2 },
};

describe('leaveOutOfListPage', () => {
  it('takes one the page holds off its cards and its count', () => {
    expect(
      leaveOutOfListPage({ listPage: SECOND_PAGE, ids: [ACME.id] }),
    ).toEqual({
      content: [GLOBEX],
      page: { size: 12, number: 1, totalElements: 13, totalPages: 2 },
    });
  });

  it('counts one page fewer once the last page has none left', () => {
    expect(
      leaveOutOfListPage({ listPage: SECOND_PAGE, ids: [ACME.id, GLOBEX.id] }),
    ).toEqual({
      content: [],
      page: { size: 12, number: 1, totalElements: 12, totalPages: 1 },
    });
  });

  it('counts no pages once nothing is left', () => {
    const onlyAcme = {
      content: [ACME],
      page: { size: 12, number: 0, totalElements: 1, totalPages: 1 },
    };

    expect(leaveOutOfListPage({ listPage: onlyAcme, ids: [ACME.id] })).toEqual({
      content: [],
      page: { size: 12, number: 0, totalElements: 0, totalPages: 0 },
    });
  });

  it("keeps the API's numbers for one the page doesn't hold", () => {
    expect(
      leaveOutOfListPage({ listPage: SECOND_PAGE, ids: [INITECH_ID] }),
    ).toEqual(SECOND_PAGE);
  });
});
