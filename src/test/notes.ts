import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';
import { ACME } from './jobApplications.ts';
import type { renderRoute } from './renderRoute.tsx';

type Note = components['schemas']['NoteResponse'];
type Screen = Awaited<ReturnType<typeof renderRoute>>;

export const NOTES_PATH = '/api/job-applications/{jobApplicationId}/notes';
export const NOTE_PATH =
  '/api/job-applications/{jobApplicationId}/notes/{noteId}';

export const RECRUITER_NOTE = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2a01',
  jobApplicationId: ACME.id,
  content: 'Ada from recruiting called',
  important: false,
  createdAt: '2026-12-03T09:15:00.123456Z',
  updatedAt: '2026-12-03T09:15:00.123456Z',
} satisfies Note;

export const INTERVIEW_NOTE = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f2a02',
  jobApplicationId: ACME.id,
  content: 'Ask about the on-call rota',
  important: true,
  createdAt: '2026-12-07T15:40:00Z',
  updatedAt: '2026-12-07T15:40:00Z',
} satisfies Note;

export const NOTE_NOT_FOUND = {
  title: 'Note not found',
  status: 404,
  detail: `Note ${RECRUITER_NOTE.id} not found`,
} satisfies components['schemas']['NoteNotFoundProblem'];

export function answersNotes(notes: Note[]) {
  return http.get(NOTES_PATH, ({ response }) => response(200).json(notes));
}

export function getNoteItems(screen: Screen) {
  return screen.getByRole('list', { name: 'Notes' }).getByRole('listitem');
}

export function getNote({
  screen,
  content,
}: {
  screen: Screen;
  content: string;
}) {
  return getNoteItems(screen).filter({ hasText: content });
}
