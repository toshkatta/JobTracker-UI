import { HttpResponse } from 'msw';
import { expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { components } from '@/shared/api/schema.d.ts';
import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';
import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  answersJobApplications,
  pageOf,
  SERVER_ERROR,
} from '@/test/jobApplications.ts';
import { delayFrames, waitOutLateFrames } from '@/test/lateFrames.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import {
  expectCannotClose,
  expectStaysOpen,
  getDiscardConfirmation,
  isDrawnOver,
} from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { pasteOver, typeOver } from '@/test/replaceText.ts';
import { setViewport } from '@/test/viewport.ts';

type Request = components['schemas']['JobApplicationRequest'];

const answersAcmeList = answersJobApplications(pageOf({ content: [ACME] }));

// Half past noon in the test browser's time zone, Sofia, UTC+2.
const NOW = new Date(2026, 11, 10, 12, 30, 45);

const GLOBEX = {
  ...ACME,
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a03',
  company: 'Globex',
  position: 'Frontend Developer',
  status: 'APPLIED',
  salary: null,
  appliedOn: '2026-12-10T10:30:00Z',
  createdAt: '2026-12-10T10:30:45Z',
  updatedAt: '2026-12-10T10:30:45Z',
} satisfies components['schemas']['JobApplicationResponse'];

const GLOBEX_REQUEST = {
  company: 'Globex',
  position: 'Frontend Developer',
  status: 'APPLIED',
  // Now, rounded down to the minute, in UTC.
  appliedOn: '2026-12-10T10:30:00.000Z',
  salary: null,
} satisfies Request;

// Only the clock the form reads; timers stay real.
function freezeDateAt(now: Date) {
  vi.useFakeTimers({ toFake: ['Date'], now });
  onTestFinished(() => {
    vi.useRealTimers();
  });
}

const createdGlobex = () => HttpResponse.json(GLOBEX, { status: 201 });

// The requests that reach the API, answered as `answer` says.
function answersCreate(
  answer: () => Response | Promise<Response> = createdGlobex,
) {
  const requests: Request[] = [];
  const handler = http.post('/api/job-applications', async ({ request }) => {
    requests.push(await request.clone().json());
    return answer();
  });
  return { requests, handler };
}

const answersGlobex = http.get('/api/job-applications/{id}', ({ response }) =>
  response(200).json(GLOBEX),
);

function failValidation(errors: components['schemas']['ProblemFieldError'][]) {
  return {
    title: 'Validation failed',
    status: 400,
    detail: 'Request validation failed',
    errors,
  } satisfies components['schemas']['BadRequestProblem'];
}

async function renderList({
  url = '/',
  handlers = [answersAcmeList],
}: {
  url?: string;
  handlers?: Parameters<typeof renderRoute>[0]['handlers'];
} = {}) {
  const screen = await renderRoute({
    url,
    handlers: [answersRefresh, answersCurrentUser, ...handlers],
  });
  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  return screen;
}

function getCreateModal(screen: Awaited<ReturnType<typeof renderRoute>>) {
  return screen.getByRole('dialog', { name: 'New job application' });
}

// The create modal, opened from the list.
async function renderCreateModal({
  handlers = [],
}: { handlers?: Parameters<typeof renderRoute>[0]['handlers'] } = {}) {
  const screen = await renderList({
    handlers: [...handlers, answersAcmeList],
  });
  await screen.getByRole('button', { name: 'New job application' }).click();
  const modal = getCreateModal(screen);
  await expect.element(modal).toBeVisible();
  return { screen, modal };
}

async function fillGlobex(modal: ReturnType<typeof getCreateModal>) {
  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');
  await modal
    .getByRole('textbox', { name: 'Position' })
    .fill('Frontend Developer');
}

// Long enough for the form to check its values again.
const FORM_CHECK_MS = 300;

const UNREADABLE_APPLIED_ON = 'Enter when you applied, like 2 Dec 2026, 09:30.';

// The create modal at NOW, filled in except for the Applied On to try.
async function renderFilledModal() {
  freezeDateAt(NOW);
  const { requests, handler } = answersCreate();
  const { screen, modal } = await renderCreateModal({
    handlers: [handler, answersGlobex],
  });
  await fillGlobex(modal);
  return {
    screen,
    modal,
    requests,
    appliedOn: modal.getByRole('textbox', { name: 'Applied On' }),
    times: modal.getByRole('listbox', { name: 'Time' }),
    submit: modal.getByRole('button', { name: 'Add job application' }),
  };
}

it('opens the create modal from the list, with the company focused and the URL left as it was', async () => {
  const screen = await renderList();
  await expect
    .element(screen.getByRole('link', { name: /^Acme/ }))
    .toBeVisible();

  await screen.getByRole('button', { name: 'New job application' }).click();

  const modal = getCreateModal(screen);
  await expect.element(modal).toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  await expect
    .element(modal.getByRole('textbox', { name: 'Company' }))
    .toHaveFocus();
});

it('opens the create modal from the empty list', async () => {
  const screen = await renderList({
    handlers: [answersJobApplications(pageOf({ content: [] }))],
  });

  await screen.getByRole('button', { name: 'New job application' }).click();

  await expect.element(getCreateModal(screen)).toBeVisible();
});

it.for(['Escape', 'Close'])(
  'closes the create modal with %s, leaving the list as it was',
  async (way) => {
    const screen = await renderList({ url: '/?sort=company' });
    const opener = screen.getByRole('button', { name: 'New job application' });
    await opener.click();
    const modal = getCreateModal(screen);
    await expect.element(modal).toBeVisible();

    await (way === 'Escape'
      ? userEvent.keyboard('{Escape}')
      : modal.getByRole('button', { name: 'Close' }).click());

    await expect.element(modal).not.toBeInTheDocument();
    expect(screen.router.state.location.href).toBe('/?sort=company');
    await expect.element(opener).toHaveFocus();
  },
);

it('starts with Status Applied, Applied On now rounded down to the minute, and no salary', async () => {
  freezeDateAt(NOW);
  const { modal } = await renderCreateModal();

  await expect
    .element(modal.getByRole('combobox', { name: 'Status' }))
    .toHaveTextContent('Applied');
  await expect
    .element(modal.getByRole('textbox', { name: 'Applied On' }))
    .toHaveValue('10 Dec 2026, 12:30');
  await expect
    .element(modal.getByRole('textbox', { name: 'Salary' }))
    .toHaveValue('');
});

it('saves on Enter, then lands on the new detail page with a toast, and the list holds it', async () => {
  freezeDateAt(NOW);
  let isGlobexCreated = false;
  const { requests, handler } = answersCreate(() => {
    isGlobexCreated = true;
    return createdGlobex();
  });
  const { screen, modal } = await renderCreateModal({
    handlers: [
      handler,
      answersGlobex,
      http.get('/api/job-applications', ({ response }) =>
        response(200).json(
          pageOf({ content: isGlobexCreated ? [GLOBEX, ACME] : [ACME] }),
        ),
      ),
    ],
  });
  await fillGlobex(modal);

  await userEvent.keyboard('{Enter}');

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();
  expect(screen.router.state.location.pathname).toBe(
    `/job-applications/${GLOBEX.id}`,
  );
  expect(requests).toEqual([GLOBEX_REQUEST]);
  await expect
    .element(
      screen
        .getByRole('region', { name: /^Notifications/ })
        .getByText('Added Frontend Developer at Globex', { exact: true }),
    )
    .toBeVisible();

  await screen.getByRole('link', { name: 'Back to the list' }).click();

  await expect
    .element(screen.getByRole('link', { name: /^Globex/ }))
    .toBeVisible();
});

it("returns to the list on back from the new Job Application's page", async () => {
  const { handler } = answersCreate();
  const { screen, modal } = await renderCreateModal({
    handlers: [handler, answersGlobex],
  });
  await fillGlobex(modal);
  await userEvent.keyboard('{Enter}');
  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();

  screen.router.history.back();

  await expect
    .element(
      screen.getByRole('heading', { level: 1, name: 'Job applications' }),
    )
    .toBeVisible();
  await expect.element(getCreateModal(screen)).not.toBeInTheDocument();
});

it('sends a picked date and time as the same moment in UTC', async () => {
  freezeDateAt(NOW);
  const { requests, handler } = answersCreate();
  const { screen, modal } = await renderCreateModal({
    handlers: [handler, answersGlobex],
  });
  await fillGlobex(modal);

  await modal.getByRole('textbox', { name: 'Applied On' }).click();
  await modal
    .getByRole('gridcell', { name: 'Choose Thursday, December 3rd, 2026' })
    .click();
  await modal
    .getByRole('listbox', { name: 'Time' })
    .getByRole('option', { name: '09:15', exact: true })
    .click();
  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();
  // 09:15 in Sofia, UTC+2.
  expect(requests.map(({ appliedOn }) => appliedOn)).toEqual([
    '2026-12-03T07:15:00.000Z',
  ]);
});

it('refuses an Applied On later than now without sending anything', async () => {
  freezeDateAt(NOW);
  const { requests, handler } = answersCreate();
  const { modal } = await renderCreateModal({ handlers: [handler] });
  await fillGlobex(modal);
  const appliedOn = modal.getByRole('textbox', { name: 'Applied On' });
  await appliedOn.fill('10 Dec 2026, 12:31');

  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription("Can't be later than now.");
  await expect.element(appliedOn).toHaveFocus();
  expect(requests).toEqual([]);
});

it('refuses a company of only spaces without sending anything', async () => {
  const { requests, handler } = answersCreate();
  const { modal } = await renderCreateModal({ handlers: [handler] });
  await fillGlobex(modal);
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('   ');

  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect
    .element(company)
    .toHaveAccessibleDescription('Enter the company.');
  expect(requests).toEqual([]);
});

it('sends a salary pasted as the cards show it as the plain number', async () => {
  freezeDateAt(NOW);
  const { requests, handler } = answersCreate();
  const { screen, modal } = await renderCreateModal({
    handlers: [handler, answersGlobex],
  });
  await pasteOver({
    field: modal.getByRole('textbox', { name: 'Salary' }),
    text: `55${NO_BREAK_SPACE}000`,
  });
  await fillGlobex(modal);

  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();
  expect(requests).toEqual([{ ...GLOBEX_REQUEST, salary: 55_000 }]);
});

it('focuses the first invalid field on Enter and sends nothing', async () => {
  const { requests, handler } = answersCreate();
  const { modal } = await renderCreateModal({ handlers: [handler] });
  const salary = modal.getByRole('textbox', { name: 'Salary' });
  await salary.fill('1.5');

  await userEvent.keyboard('{Enter}');

  const company = modal.getByRole('textbox', { name: 'Company' });
  await expect.element(company).toHaveFocus();
  await expect
    .element(company)
    .toHaveAccessibleDescription('Enter the company.');
  await expect
    .element(salary)
    .toHaveAccessibleDescription(
      'Enter a whole number of euros, or leave it empty. Optional, gross per year, in whole euros.',
    );
  expect(requests).toEqual([]);
});

it('closes only the calendar on Escape, keeping the modal open', async () => {
  const { modal } = await renderCreateModal();
  await modal.getByRole('textbox', { name: 'Applied On' }).click();
  const times = modal.getByRole('listbox', { name: 'Time' });
  await expect.element(times).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(times).not.toBeInTheDocument();
  await expectStaysOpen(modal);
});

it('fits the open calendar, its days and its times, in a phone-width window', async () => {
  freezeDateAt(NOW);
  const { modal } = await renderCreateModal();

  await modal.getByRole('textbox', { name: 'Applied On' }).click();

  await expect
    .element(modal.getByRole('rowgroup', { name: 'Month December, 2026' }))
    .toBeInViewport({ ratio: 1 });
  await expect
    .element(modal.getByRole('listbox', { name: 'Time' }))
    .toBeInViewport({ ratio: 1 });
});

it('keeps the open calendar the same size', async () => {
  const { modal } = await renderCreateModal();
  await modal.getByRole('textbox', { name: 'Applied On' }).click();
  const times = modal.getByRole('listbox', { name: 'Time' });
  await expect.element(times).toBeVisible();
  // Not the bounding box, which is smaller while the modal still zooms in.
  const heightOf = () => times.element().clientHeight;
  const opened = heightOf();

  await new Promise((resolve) => setTimeout(resolve, 1000));

  expect(heightOf()).toBe(opened);
});

it('focuses Applied On when both it and the salary below it are invalid', async () => {
  const { modal } = await renderCreateModal();
  await fillGlobex(modal);
  const appliedOn = modal.getByRole('textbox', { name: 'Applied On' });
  const salary = modal.getByRole('textbox', { name: 'Salary' });
  await appliedOn.fill('');
  await salary.fill('abc');

  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect.element(salary).toHaveAttribute('aria-invalid', 'true');
  await expect.element(appliedOn).toHaveFocus();
});

it('puts the API field errors on their fields, focusing the first', async () => {
  const { handler } = answersCreate(() =>
    HttpResponse.json(
      failValidation([
        { field: 'position', message: 'size must be between 0 and 100' },
        { field: 'company', message: 'must not be blank' },
      ]),
      { status: 400, headers: problemHeaders },
    ),
  );
  const { modal } = await renderCreateModal({ handlers: [handler] });
  await fillGlobex(modal);

  await modal.getByRole('button', { name: 'Add job application' }).click();

  const company = modal.getByRole('textbox', { name: 'Company' });
  await expect
    .element(company)
    .toHaveAccessibleDescription('must not be blank');
  await expect
    .element(modal.getByRole('textbox', { name: 'Position' }))
    .toHaveAccessibleDescription('size must be between 0 and 100');
  await expect.element(company).toHaveFocus();
});

it.for([
  {
    failure: 'a 400 with no field errors',
    answer: () =>
      HttpResponse.json(
        {
          title: 'Bad Request',
          status: 400,
          detail: 'Failed to read request',
        } satisfies components['schemas']['BadRequestProblem'],
        { status: 400, headers: problemHeaders },
      ),
    message: "Couldn't save the job application. Try again.",
  },
  {
    failure: 'a 500',
    answer: () =>
      HttpResponse.json(SERVER_ERROR, { status: 500, headers: problemHeaders }),
    message: "Couldn't save the job application. Try again.",
  },
  {
    failure: 'no answer',
    answer: () => HttpResponse.error(),
    message: "Can't reach the server. Check your connection.",
  },
])(
  'says what failed after $failure, keeping the modal open',
  async ({ answer, message }) => {
    const { modal } = await renderCreateModal({
      handlers: [http.post('/api/job-applications', answer)],
    });
    await fillGlobex(modal);

    await modal.getByRole('button', { name: 'Add job application' }).click();

    await expect.element(modal.getByRole('alert')).toHaveTextContent(message);
    await expect.element(modal).toBeVisible();
  },
);

it('shows what failed in view in a short window, however far the fields are scrolled', async () => {
  await setViewport({ width: 350, height: 450 });
  const { modal } = await renderCreateModal({
    handlers: [
      http.post('/api/job-applications', () =>
        HttpResponse.json(SERVER_ERROR, {
          status: 500,
          headers: problemHeaders,
        }),
      ),
    ],
  });
  await fillGlobex(modal);
  const salary = modal.getByRole('textbox', { name: 'Salary' });
  await salary.click();
  await expect
    .element(modal.getByRole('textbox', { name: 'Company' }))
    .not.toBeInViewport();

  await modal.getByRole('button', { name: 'Add job application' }).click();

  const message = modal.getByRole('alert');
  await expect
    .element(message)
    .toHaveTextContent("Couldn't save the job application. Try again.");
  await expect.element(message).toBeInViewport({ ratio: 1 });
});

it('opens the Status list over the buttons', async () => {
  await setViewport({ width: 350, height: 600 });
  const { modal } = await renderCreateModal();
  const submit = modal.getByRole('button', { name: 'Add job application' });

  await modal.getByRole('combobox', { name: 'Status' }).click();

  const list = modal.getByRole('listbox');
  await expect.element(list).toBeVisible();
  await expect
    .poll(() =>
      isDrawnOver({ popup: list.element(), covered: submit.element() }),
    )
    .toBe(true);
});

it('shows the submit button loading and refuses to close while saving', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const { handler } = answersCreate(async () => {
    await answerAllowed;
    return createdGlobex();
  });
  const { screen, modal } = await renderCreateModal({
    handlers: [handler, answersGlobex],
  });
  await fillGlobex(modal);
  const submit = modal.getByRole('button', { name: 'Add job application' });

  await submit.click();

  await expect.element(submit).toHaveAttribute('aria-busy', 'true');
  await expect.element(submit).toBeDisabled();
  await expect
    .element(modal.getByRole('button', { name: 'Cancel' }))
    .toBeDisabled();
  await expectCannotClose(modal);
  await modal.getByRole('button', { name: 'Close' }).click();
  await expectStaysOpen(modal);
  expect(screen.router.state.location.pathname).toBe('/');

  allowAnswer();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
    .toBeVisible();
});

it('opens the calendar with ↓, and Escape on a day closes only the calendar', async () => {
  const { modal } = await renderCreateModal();
  const appliedOn = modal.getByRole('textbox', { name: 'Applied On' });
  await appliedOn.click();
  const times = modal.getByRole('listbox', { name: 'Time' });
  // Escape before the calendar opens would close the modal instead.
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(times).not.toBeInTheDocument();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(modal.getByRole('gridcell', { selected: true }))
    .toHaveFocus();
  await userEvent.keyboard('{Escape}');

  await expect.element(times).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(appliedOn).toHaveFocus();
});

it('keeps focus in Applied On when the calendar closes, however late the next frame is', async () => {
  freezeDateAt(NOW);
  const { modal } = await renderCreateModal();
  const appliedOn = modal.getByRole('textbox', { name: 'Applied On' });
  const times = modal.getByRole('listbox', { name: 'Time' });
  delayFrames();

  await appliedOn.click();
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(times).not.toBeInTheDocument();
  await waitOutLateFrames();
  await expect.element(appliedOn).toHaveFocus();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(times).toBeVisible();
  await times.getByRole('option', { name: '09:00' }).click();
  await expect.element(times).not.toBeInTheDocument();
  await waitOutLateFrames();
  await expect.element(appliedOn).toHaveFocus();
});

it('refuses a typed Applied On on a later day without sending anything', async () => {
  freezeDateAt(NOW);
  const { requests, handler } = answersCreate();
  const { modal } = await renderCreateModal({ handlers: [handler] });
  await fillGlobex(modal);
  const appliedOn = modal.getByRole('textbox', { name: 'Applied On' });
  await appliedOn.fill('11 Dec 2026, 09:00');

  await modal.getByRole('button', { name: 'Add job application' }).click();

  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription("Can't be later than now.");
  expect(requests).toEqual([]);
});

it('hides a tooltip on the first Escape, and asks to discard a half-filled form on the second', async () => {
  const { screen, modal } = await renderCreateModal();
  await fillGlobex(modal);
  await modal.getByRole('button', { name: 'Close' }).hover();
  const tooltip = screen.getByText('Close', { exact: true });
  await expect.element(tooltip).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(tooltip).not.toBeInTheDocument();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);

  await userEvent.keyboard('{Escape}');

  await expect.element(getDiscardConfirmation(screen)).toBeVisible();
});

it.for([
  // Midnight in Sofia, UTC+2.
  { text: '01.12.2026', shown: '1 Dec 2026, 00:00', sent: '2026-11-30T22:00' },
  {
    text: '01/12/2026 09:30',
    shown: '1 Dec 2026, 09:30',
    sent: '2026-12-01T07:30',
  },
  {
    text: '1 Dec 26, 09:30',
    shown: '1 Dec 2026, 09:30',
    sent: '2026-12-01T07:30',
  },
  { text: '2026-12-01', shown: '1 Dec 2026, 00:00', sent: '2026-11-30T22:00' },
])(
  'shows a typed Applied On of $text as $shown on leaving, and sends that day',
  async ({ text, shown, sent }) => {
    const { screen, modal, requests, appliedOn, submit } =
      await renderFilledModal();
    await typeOver({ field: appliedOn, text });
    await expect
      .element(modal.getByRole('gridcell', { selected: true }))
      .toHaveAccessibleName('Choose Tuesday, December 1st, 2026');

    await userEvent.tab();

    await expect.element(appliedOn).toHaveValue(shown);

    await submit.click();

    await expect
      .element(screen.getByRole('heading', { level: 1, name: 'Globex' }))
      .toBeVisible();
    expect(requests.map(({ appliedOn: instant }) => instant)).toEqual([
      `${sent}:00.000Z`,
    ]);
  },
);

it.for([
  { way: 'typed', enter: typeOver, text: 'yesterday' },
  { way: 'typed', enter: typeOver, text: '31 Feb 2026, 09:30' },
  { way: 'typed', enter: typeOver, text: '1 Dec 2026, 9.30am' },
  { way: 'pasted', enter: pasteOver, text: 'yesterday' },
])(
  'keeps "$text" $way over a date, with an error once the User leaves it, and sends nothing',
  async ({ enter, text }) => {
    const { modal, requests, appliedOn, submit } = await renderFilledModal();

    await enter({
      field: appliedOn,
      text,
    });

    await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
    expect(modal.getByRole('gridcell', { selected: true }).all()).toHaveLength(
      0,
    );

    await userEvent.tab();

    await expect
      .element(appliedOn)
      .toHaveAccessibleDescription(UNREADABLE_APPLIED_ON);
    await expect.element(appliedOn).toHaveValue(text);

    await submit.click();

    await expect.element(appliedOn).toHaveFocus();

    await expect.element(appliedOn).toHaveValue(text);
    expect(requests).toEqual([]);
  },
);

it('shows the error on leaving an Applied On that is no date, until it can be read', async () => {
  const { modal, appliedOn } = await renderFilledModal();
  await appliedOn.fill('');
  await typeOver({ field: appliedOn, text: '15.12' });
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');

  await modal.getByRole('heading', { name: 'New job application' }).click();

  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription(UNREADABLE_APPLIED_ON);
  await expect.element(appliedOn).toHaveValue('15.12');

  await appliedOn.fill('');
  await expect.element(appliedOn).toHaveAttribute('aria-invalid', 'true');
  await appliedOn.fill('1 De');
  await expect.element(appliedOn).toHaveAttribute('aria-invalid', 'true');
  await appliedOn.fill('1 Dec 2026');
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
});

// Once submitted, the form checks its values again after each change.
it('waits for the User to finish typing Applied On again after a refused submit', async () => {
  const { modal, appliedOn, submit } = await renderFilledModal();
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('');
  await submit.click();
  await expect.element(company).toHaveAttribute('aria-invalid', 'true');

  await typeOver({ field: appliedOn, text: '1 De' });
  await new Promise((resolve) => setTimeout(resolve, FORM_CHECK_MS));

  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');

  await userEvent.tab();

  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription(UNREADABLE_APPLIED_ON);
});

it('closes the calendar on Enter over text that is no date, showing the error and picking nothing', async () => {
  const { modal, requests, appliedOn, times } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: 'yesterday' });
  await expect.element(times).toBeVisible();

  await userEvent.keyboard('{Enter}');

  await expect.element(times).not.toBeInTheDocument();
  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription(UNREADABLE_APPLIED_ON);
  await expect.element(appliedOn).toHaveValue('yesterday');
  await expect.element(appliedOn).toHaveFocus();
  await expectStaysOpen(modal);

  await userEvent.keyboard('{Enter}');

  await expectStaysOpen(modal);
  await expect.element(appliedOn).toHaveFocus();
  expect(requests).toEqual([]);
});

it('shows no error while the User is still in the calendar of the field, and shows it once they leave both', async () => {
  const { modal, appliedOn, times } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: 'yesterday' });
  await expect.element(times).toBeVisible();

  await modal.getByRole('button', { name: 'Previous Month' }).click();
  // This press removes the button, as no later month can be picked.
  await modal.getByRole('button', { name: 'Next Month' }).click();
  await modal.getByRole('heading', { name: 'December 2026' }).click();
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
  await expect.element(times).toBeVisible();

  await modal.getByRole('heading', { name: 'New job application' }).click();

  await expect
    .element(appliedOn)
    .toHaveAccessibleDescription(UNREADABLE_APPLIED_ON);
});

it('closes only the calendar on Escape after presses on its other parts', async () => {
  const { modal, appliedOn, times } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: 'yesterday' });
  await expect.element(times).toBeVisible();
  await modal.getByRole('button', { name: 'Previous Month' }).click();
  // This press removes the button, as no later month can be picked.
  await modal.getByRole('button', { name: 'Next Month' }).click();
  await modal.getByRole('heading', { name: 'December 2026' }).click();
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
  await expect.element(appliedOn).toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(times).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(appliedOn).toHaveFocus();
});

it('returns to the field with its text and no error when Escape closes the calendar', async () => {
  const { modal, appliedOn, times } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: 'yesterday' });
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(appliedOn).not.toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.element(times).not.toBeInTheDocument();
  await expect.element(appliedOn).toHaveFocus();
  await expect.element(appliedOn).toHaveValue('yesterday');
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
  await expectStaysOpen(modal);
});

it('fills in now, never a later time, when the User picks today over a later time of day', async () => {
  const { modal, appliedOn } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: '2 Dec 2026, 21:15' });

  await modal
    .getByRole('gridcell', { name: 'Choose Thursday, December 10th, 2026' })
    .click();

  await expect.element(appliedOn).toHaveValue('10 Dec 2026, 12:30');
});

it('replaces text that is no date, and its error, with a picked day', async () => {
  const { modal, appliedOn } = await renderFilledModal();
  await appliedOn.fill('yesterday');
  await userEvent.tab();
  await expect.element(appliedOn).toHaveAttribute('aria-invalid', 'true');

  await appliedOn.click();
  await modal
    .getByRole('gridcell', { name: 'Choose Thursday, December 3rd, 2026' })
    .click();

  await expect.element(appliedOn).toHaveValue('3 Dec 2026, 00:00');
  await expect.element(appliedOn).not.toHaveAttribute('aria-invalid');
});

it('fills in the start of a day picked by keyboard over text that is no date', async () => {
  const { appliedOn, times } = await renderFilledModal();
  await typeOver({ field: appliedOn, text: 'yesterday' });
  await expect.element(times).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(appliedOn).not.toHaveFocus();

  await userEvent.keyboard('{ArrowLeft}{Enter}');

  await expect.element(appliedOn).toHaveValue('9 Dec 2026, 00:00');
});
