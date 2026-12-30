import { holdsAnswer } from './holdsAnswer.ts';
import { http } from './http.ts';
import { ACME, ACME_NOT_FOUND } from './jobApplications.ts';
import { answerProblem } from './logIn.ts';
import {
  getNote,
  INTERVIEW_NOTE,
  NOTE_PATH,
  NOTES_PATH,
  RECRUITER_NOTE,
} from './notes.ts';
import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

export async function deleteRecruiterNote(screen: Screen) {
  await getNote({ screen, content: RECRUITER_NOTE.content })
    .getByRole('button', { name: 'Delete note' })
    .click();
  await screen
    .getByRole('dialog', { name: 'Delete this note?' })
    .getByRole('button', { name: 'Delete' })
    .click();
}

// Answers as the API does once the Job Application is deleted elsewhere: a
// change to a Note waits for answerGone, and the Notes aren't found after it.
export function fakesAcmeGone() {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let isGone = false;
  async function answerChange() {
    await answerAllowed;
    return answerProblem(ACME_NOT_FOUND);
  }
  const handlers = [
    http.get(NOTES_PATH, ({ params, response }) =>
      isGone && params.jobApplicationId === ACME.id
        ? response.untyped(answerProblem(ACME_NOT_FOUND))
        : response(200).json([RECRUITER_NOTE, INTERVIEW_NOTE]),
    ),
    http.put(NOTE_PATH, async ({ response }) =>
      response.untyped(await answerChange()),
    ),
    http.delete(NOTE_PATH, async ({ response }) =>
      response.untyped(await answerChange()),
    ),
  ];
  function answerGone() {
    isGone = true;
    allowAnswer();
  }
  return { handlers, answerGone };
}

export function holdsFlagAnswer(answer: () => Response) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const handler = http.put(NOTE_PATH, async ({ response }) => {
    requestCount += 1;
    await answerAllowed;
    return response.untyped(answer());
  });
  return { handler, allowAnswer, getRequestCount: () => requestCount };
}
