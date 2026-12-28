import { expect } from 'vitest';

import { holdsAnswer } from './holdsAnswer.ts';
import { http } from './http.ts';
import { ACME, SERVER_ERROR } from './jobApplications.ts';
import { answerProblem } from './logIn.ts';
import type { renderRoute } from './renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

export const DELETED_MESSAGE = 'Deleted Backend Developer at Acme';
export const DELETE_FAILED_MESSAGE =
  "Couldn't delete Backend Developer at Acme. Try again.";
export const DELETE_UNREACHABLE_MESSAGE =
  "Couldn't delete Backend Developer at Acme. Check your connection.";

export function answerDeleted() {
  return new Response(null, { status: 204 });
}

export function answerServerError() {
  return answerProblem(SERVER_ERROR);
}

// Acme's delete stays unanswered until `answerDelete()`.
export function holdsAcmeDelete(answer: () => Response = answerDeleted) {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  let requestCount = 0;
  const handler = http.delete(
    '/api/job-applications/{id}',
    async ({ params, response }) => {
      if (params.id !== ACME.id) {
        return undefined;
      }
      requestCount += 1;
      await answerAllowed;
      return response.untyped(answer());
    },
  );
  return {
    handler,
    answerDelete: allowAnswer,
    getRequestCount: () => requestCount,
  };
}

export async function askToDeleteJobApplication(screen: Screen) {
  await screen.getByRole('button', { name: 'Delete', exact: true }).click();
  const confirmation = screen.getByRole('dialog', {
    name: 'Delete this job application?',
  });
  await expect.element(confirmation).toBeVisible();
  return {
    confirmation,
    confirmDelete: confirmation.getByRole('button', { name: 'Delete' }),
  };
}

export async function deleteJobApplication(screen: Screen) {
  const { confirmDelete } = await askToDeleteJobApplication(screen);
  await confirmDelete.click();
}

// The company on each of the list's cards, in order.
export function getCompanies(screen: Screen) {
  return screen
    .getByRole('main')
    .getByRole('heading', { level: 2 })
    .all()
    .map((heading) => heading.element().textContent);
}
