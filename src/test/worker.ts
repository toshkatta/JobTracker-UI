import { setupWorker } from 'msw/browser';

import { http } from './http.ts';
import { refusesRefresh } from './logIn.ts';
import { answersNotes } from './notes.ts';

// Home asks for the User's Job Applications; tests about something else find
// none there unless they answer it themselves.
const PAGE_SIZE = 12;

const answersNoJobApplications = http.get(
  '/api/job-applications',
  ({ response }) =>
    response(200).json({
      content: [],
      page: { size: PAGE_SIZE, number: 0, totalElements: 0, totalPages: 0 },
    }),
);

// So does the detail page for the Job Application's Notes.
const answersNoNotes = answersNotes([]);

// A fresh browser has no refresh cookie, so the app starts logged out unless a
// test's own handlers answer the start-up refresh.
export const worker = setupWorker(
  refusesRefresh,
  answersNoJobApplications,
  answersNoNotes,
);
