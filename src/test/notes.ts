import type { components } from '@/shared/api/schema.d.ts';

import { http } from './http.ts';
import { ACME } from './jobApplications.ts';

type Note = components['schemas']['NoteResponse'];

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

export function answersNotes(notes: Note[]) {
  return http.get(
    '/api/job-applications/{jobApplicationId}/notes',
    ({ response }) => response(200).json(notes),
  );
}
