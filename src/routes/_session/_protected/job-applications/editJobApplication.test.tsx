import { HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  ACME_PATH,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';
import { getToasts } from '@/test/toasts.ts';

type JobApplication = components['schemas']['JobApplicationResponse'];
type Request = components['schemas']['JobApplicationRequest'];

// Rejected, and applied on a moment with microseconds, as the API can send.
const REJECTED_ACME = {
  ...ACME,
  status: 'REJECTED',
  appliedOn: '2026-12-02T12:00:00.123456Z',
} satisfies JobApplication;

const answersJobApplicationsEmpty = http.get(
  '/api/job-applications',
  ({ response }) => response(200).json(pageOf({ content: [] })),
);

// What the form holds when it opens, as the request it sends.
const REJECTED_ACME_REQUEST = {
  company: REJECTED_ACME.company,
  position: REJECTED_ACME.position,
  status: REJECTED_ACME.status,
  appliedOn: REJECTED_ACME.appliedOn,
  salary: REJECTED_ACME.salary,
} satisfies Request;

// The API keeps whatever was last saved: the detail and the list read it, and
// each edit request is kept for the test to check.
function fakesJobApplicationApi() {
  let saved: JobApplication = REJECTED_ACME;
  const requests: Request[] = [];
  const handlers = [
    http.put('/api/job-applications/{id}', async ({ request, response }) => {
      const body = await request.clone().json();
      requests.push(body);
      saved = { ...saved, ...body, updatedAt: '2026-12-21T10:00:00Z' };
      return response(200).json(saved);
    }),
    http.get('/api/job-applications/{id}', ({ response }) =>
      response(200).json(saved),
    ),
    http.get('/api/job-applications', ({ response }) =>
      response(200).json(pageOf({ content: [saved] })),
    ),
  ];
  return { requests, handlers };
}

async function renderAcme({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      ...handlers,
      http.get('/api/job-applications/{id}', ({ response }) =>
        response(200).json(REJECTED_ACME),
      ),
    ],
  });
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Acme' }))
    .toBeVisible();
  return screen;
}

function answersEdit(answer: () => Response) {
  const requests: Request[] = [];
  const handler = http.put(
    '/api/job-applications/{id}',
    async ({ request, response }) => {
      requests.push(await request.clone().json());
      return response.untyped(answer());
    },
  );
  return { requests, handler };
}

async function chooseStatus({
  modal,
  status,
}: {
  modal: ReturnType<typeof getEditModal>;
  status: string;
}) {
  await modal.getByRole('combobox', { name: 'Status' }).click();
  await modal.getByRole('option', { name: status }).click();
}

function getEditModal(screen: Awaited<ReturnType<typeof renderRoute>>) {
  return screen.getByRole('dialog', { name: 'Edit job application' });
}

async function renderEditModal({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const screen = await renderAcme({ handlers });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await expect.element(modal).toBeVisible();
  return { screen, modal };
}

it('opens the edit modal from the detail page, filled in, with Applied On in local time and the URL left as it was', async () => {
  const { screen, modal } = await renderEditModal();

  await expect
    .element(modal.getByRole('textbox', { name: 'Company' }))
    .toHaveValue('Acme');
  await expect
    .element(modal.getByRole('textbox', { name: 'Position' }))
    .toHaveValue('Backend Developer');
  await expect
    .element(modal.getByRole('combobox', { name: 'Status' }))
    .toHaveTextContent('Rejected');
  // 12:00 UTC in Sofia, UTC+2.
  await expect
    .element(modal.getByRole('textbox', { name: 'Applied On' }))
    .toHaveValue('2 Dec 2026, 14:00');
  await expect
    .element(modal.getByRole('textbox', { name: 'Salary' }))
    .toHaveValue('55000');
  expect(screen.router.state.location.href).toBe(ACME_PATH);
});

it('saves a Status moved back from Rejected to Applied, sending Applied On as received, then shows it on the detail page and in the list', async () => {
  const { requests, handlers } = fakesJobApplicationApi();
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, ...handlers],
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await chooseStatus({ modal, status: 'Applied' });

  await modal.getByRole('button', { name: 'Save changes' }).click();

  const toast = getToasts(screen).getByText(
    'Saved changes to Backend Developer at Acme',
    { exact: true },
  );
  await expect.element(toast).toBeVisible();
  // The toast shows only once the modal has gone.
  expect(modal.query()).toBeNull();
  expect(requests).toEqual([{ ...REJECTED_ACME_REQUEST, status: 'APPLIED' }]);
  // The Status badge sits between the title and the position.
  await expect
    .element(screen.getByRole('main'))
    .toMatchTextContent('AcmeAppliedBackend Developer');
  expect(screen.router.state.location.pathname).toBe(ACME_PATH);

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect
    .element(
      screen
        .getByRole('link', { name: /^Acme/ })
        .getByText('Applied', { exact: true }),
    )
    .toBeVisible();
});

it('closes without sending anything or showing a toast when nothing changed', async () => {
  const { requests, handler } = answersEdit(() =>
    HttpResponse.json(REJECTED_ACME),
  );
  const { screen, modal } = await renderEditModal({ handlers: [handler] });
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('Acme Corp');
  await company.fill('Acme');

  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect.element(modal).not.toBeInTheDocument();
  await expect
    .element(screen.getByRole('button', { name: 'Edit', exact: true }))
    .toHaveFocus();
  expect(requests).toEqual([]);
  expect(getToasts(screen).all()).toHaveLength(0);
});

it('opens again with the saved values after an edit', async () => {
  const { handlers } = fakesJobApplicationApi();
  const { screen, modal } = await renderEditModal({ handlers });
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp');
  await modal.getByRole('button', { name: 'Save changes' }).click();
  await expect.element(modal).not.toBeInTheDocument();

  await screen.getByRole('button', { name: 'Edit', exact: true }).click();

  await expect
    .element(getEditModal(screen).getByRole('textbox', { name: 'Company' }))
    .toHaveValue('Acme Corp');
});

it('sends the User to the list with a message, without asking to discard, when the Job Application was deleted while being edited', async () => {
  const { handler } = answersEdit(() =>
    HttpResponse.json(ACME_NOT_FOUND, { status: 404, headers: problemHeaders }),
  );
  const { screen, modal } = await renderEditModal({
    handlers: [handler, answersJobApplicationsEmpty],
  });
  await chooseStatus({ modal, status: 'Applied' });

  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect
    .element(
      screen.getByText(
        "Couldn't find that job application. It may have been deleted.",
        { exact: true },
      ),
    )
    .toBeVisible();
  // The toast shows only once the modal has gone.
  expect(modal.query()).toBeNull();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  expect(
    screen.getByRole('dialog', { name: 'Discard changes?' }).all(),
  ).toHaveLength(0);
});

it('puts the API field errors on their fields, keeping the modal open', async () => {
  const { handler } = answersEdit(() =>
    HttpResponse.json(
      {
        title: 'Validation failed',
        status: 400,
        detail: 'Request validation failed',
        errors: [{ field: 'position', message: 'must not be blank' }],
      } satisfies components['schemas']['BadRequestProblem'],
      { status: 400, headers: problemHeaders },
    ),
  );
  const { modal } = await renderEditModal({ handlers: [handler] });
  await chooseStatus({ modal, status: 'Applied' });

  await modal.getByRole('button', { name: 'Save changes' }).click();

  const position = modal.getByRole('textbox', { name: 'Position' });
  await expect
    .element(position)
    .toHaveAccessibleDescription('must not be blank');
  await expect.element(position).toHaveFocus();
  await expectStaysOpen(modal);
});

it('says the save failed after a 500, keeping the modal open with no toast', async () => {
  const { handler } = answersEdit(() =>
    HttpResponse.json(SERVER_ERROR, { status: 500, headers: problemHeaders }),
  );
  const { screen, modal } = await renderEditModal({ handlers: [handler] });
  await chooseStatus({ modal, status: 'Applied' });

  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect
    .element(modal.getByRole('alert'))
    .toHaveTextContent("Couldn't save the job application. Try again.");
  await expectStaysOpen(modal);
  expect(getToasts(screen).all()).toHaveLength(0);
});

it.for([
  {
    way: 'a click',
    outline: 'no outline',
    hasOutline: false,
    press: (save: Locator) => save.click(),
  },
  {
    way: 'Enter',
    outline: 'an outline',
    hasOutline: true,
    press: async (save: Locator) => {
      save.element().focus();
      await userEvent.keyboard('{Enter}');
    },
  },
])(
  'gives the save button the focus back, with $outline, when a save sent with $way fails',
  async ({ hasOutline, press }) => {
    const { handler } = answersEdit(() =>
      HttpResponse.json(SERVER_ERROR, { status: 500, headers: problemHeaders }),
    );
    const { modal } = await renderEditModal({ handlers: [handler] });
    // Typing first: the browser could then outline the button even after a click.
    await userEvent.type(
      modal.getByRole('textbox', { name: 'Company' }),
      ' Corp',
    );
    const save = modal.getByRole('button', { name: 'Save changes' });

    await press(save);

    await expect.element(modal.getByRole('alert')).toBeVisible();
    await expect.element(save).toHaveFocus();
    expect(getComputedStyle(save.element()).outlineStyle !== 'none').toBe(
      hasOutline,
    );
  },
);

it('sends back the Applied On the form opened with, untouched, after a refetch brings another', async () => {
  let saved: JobApplication = REJECTED_ACME;
  const { requests, handler } = answersEdit(() => HttpResponse.json(saved));
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      handler,
      http.get('/api/job-applications/{id}', ({ response }) =>
        response(200).json(saved),
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await chooseStatus({ modal, status: 'Applied' });
  saved = { ...REJECTED_ACME, appliedOn: '2026-12-03T12:00:00.654321Z' };

  switchBackToTab();
  // 12:00 UTC on 3 Dec in Sofia, UTC+2, on the page behind the modal.
  await expect
    .element(screen.getByRole('main'))
    .toMatchTextContent('Applied On3 Dec 2026, 14:00');
  await modal.getByRole('button', { name: 'Save changes' }).click();

  await expect.element(modal).not.toBeInTheDocument();
  expect(requests.map(({ appliedOn }) => appliedOn)).toEqual([
    REJECTED_ACME.appliedOn,
  ]);
});

it('closes the edit modal before the message when switching back to the tab finds the Job Application deleted', async () => {
  let isDeleted = false;
  const screen = await renderRoute({
    url: ACME_PATH,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplicationsEmpty,
      http.get('/api/job-applications/{id}', ({ response }) =>
        isDeleted
          ? response(404).json(ACME_NOT_FOUND, { headers: problemHeaders })
          : response(200).json(REJECTED_ACME),
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await expect.element(modal).toBeVisible();
  isDeleted = true;

  switchBackToTab();

  await expect
    .element(
      getToasts(screen).getByText(
        "Couldn't find that job application. It may have been deleted.",
        { exact: true },
      ),
    )
    .toBeVisible();
  // The toast shows only once the modal has gone.
  expect(modal.query()).toBeNull();
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
});
