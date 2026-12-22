import { expect } from 'vitest';

import type { components } from '@/shared/api/schema.d.ts';

import {
  ACME,
  ACME_PATH,
  answersAcmeAndGlobex,
  answersJobApplications,
  pageOf,
} from './jobApplications.ts';
import { answersCurrentUser, answersRefresh } from './logIn.ts';
import {
  answersNotes,
  getNoteItems,
  INTERVIEW_NOTE,
  RECRUITER_NOTE,
} from './notes.ts';
import { renderRoute } from './renderRoute.tsx';

type Note = components['schemas']['NoteResponse'];
type RenderRouteOptions = Parameters<typeof renderRoute>[0];

export async function renderAcmeNotes({
  notes = [RECRUITER_NOTE, INTERVIEW_NOTE],
  handlers = [],
}: { notes?: Note[]; handlers?: RenderRouteOptions['handlers'] } = {}) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...handlers,
      answersAcmeAndGlobex,
      answersJobApplications(pageOf({ content: [ACME] })),
      answersNotes(notes),
    ],
  });
  await expect.element(getNoteItems(screen).first()).toBeVisible();
  return screen;
}
