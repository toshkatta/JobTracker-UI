import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';

type JobApplication = components['schemas']['JobApplicationResponse'];

const PAGE_SIZE = 12;

// Midday UTC falls on the same day in every time zone the tests run in.
export const ACME = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a01',
  company: 'Acme',
  position: 'Backend Developer',
  status: 'INTERVIEW',
  salary: 55000,
  appliedOn: '2026-12-02T12:00:00Z',
  createdAt: '2026-12-02T12:05:00Z',
  updatedAt: '2026-12-09T12:30:00.123456Z',
  hasImportantNote: false,
} satisfies JobApplication;

// Its detail page.
export const ACME_PATH = `/job-applications/${ACME.id}`;

export const answersAcme = http.get(
  '/api/job-applications/{id}',
  ({ response }) => response(200).json(ACME),
);

// Names the list page's heading, for `getByRole('heading', …)`.
export const LIST_HEADING = { level: 1, name: 'Job applications' } as const;

export const SERVER_ERROR = {
  title: 'Internal Server Error',
  status: 500,
  detail: 'An unexpected error occurred',
} satisfies components['schemas']['InternalServerErrorProblem'];

// Also the API's answer for another User's Job Application.
export const ACME_NOT_FOUND = {
  title: 'Job application not found',
  status: 404,
  detail: `Job application ${ACME.id} not found`,
} satisfies components['schemas']['JobApplicationNotFoundProblem'];

// `number` is the API's page, counted from 0.
export function pageOf({
  content,
  totalElements = content.length,
  number = 0,
}: {
  content: JobApplication[];
  totalElements?: number;
  number?: number;
}) {
  return {
    content,
    page: {
      size: PAGE_SIZE,
      number,
      totalElements,
      totalPages: Math.ceil(totalElements / PAGE_SIZE),
    },
  };
}

export function answersJobApplications(page: ReturnType<typeof pageOf>) {
  return http.get('/api/job-applications', ({ response }) =>
    response(200).json(page),
  );
}

export const GLOBEX = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a02',
  company: 'Globex',
};
export const GLOBEX_PATH = `/job-applications/${GLOBEX.id}`;

export const INITECH = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a03',
  company: 'Initech',
};

export const answersAcmeAndGlobex = http.get(
  '/api/job-applications/{id}',
  ({ params, response }) =>
    response(200).json(params.id === GLOBEX.id ? GLOBEX : ACME),
);
