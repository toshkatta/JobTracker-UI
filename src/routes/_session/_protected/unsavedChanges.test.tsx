import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { holdsAnswer } from '@/test/holdsAnswer.ts';
import { http } from '@/test/http.ts';
import {
  ACME,
  ACME_NOT_FOUND,
  answersAcme,
  answersJobApplications,
  LIST_HEADING,
  pageOf,
} from '@/test/jobApplications.ts';
import {
  answersCurrentUser,
  answersRefresh,
  problemHeaders,
} from '@/test/logIn.ts';
import { expectStaysOpen, getDiscardConfirmation } from '@/test/modals.ts';
import { nextResolvedLocation } from '@/test/navigation.ts';
import { openOtherTab } from '@/test/otherTab.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { switchBackToTab } from '@/test/tabFocus.ts';

const answersAcmeList = answersJobApplications(pageOf({ content: [ACME] }));

type Screen = Awaited<ReturnType<typeof renderRoute>>;

function getCreateModal(screen: Screen) {
  return screen.getByRole('dialog', { name: 'New job application' });
}

async function renderCreateModalFromList() {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, answersAcmeList],
  });
  const opener = screen.getByRole('button', { name: 'New job application' });
  await opener.click();
  const modal = getCreateModal(screen);
  await expect.element(modal).toBeVisible();
  return { screen, modal, opener };
}

function getEditModal(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Edit job application' });
}

// The edit modal, on the detail page the User reached from the list, so back
// leads to the list.
async function renderEditModalFromList() {
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcmeList,
      answersAcme,
    ],
    shouldUseBrowserHistory: true,
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await expect.element(modal).toBeVisible();
  return { screen, modal };
}

it('asks "Discard changes?" on Escape with unsaved changes, focusing "Keep editing", which returns to the form as it was', async () => {
  const { screen, modal } = await renderCreateModalFromList();
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('Globex');

  await userEvent.keyboard('{Escape}');

  const confirmation = getDiscardConfirmation(screen);
  const keepEditing = confirmation.getByRole('button', {
    name: 'Keep editing',
  });
  await expect.element(keepEditing).toHaveFocus();
  await keepEditing.click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(company).toHaveValue('Globex');
});

it('asks on the close button with unsaved changes, and Escape in the confirmation returns to the form as it was', async () => {
  const { screen, modal } = await renderCreateModalFromList();
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('Globex');

  await modal.getByRole('button', { name: 'Close' }).click();

  const confirmation = getDiscardConfirmation(screen);
  await expect
    .element(confirmation.getByRole('button', { name: 'Keep editing' }))
    .toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(company).toHaveValue('Globex');
});

it('asks on Cancel with unsaved changes', async () => {
  const { screen, modal } = await renderCreateModalFromList();
  await modal.getByRole('textbox', { name: 'Position' }).fill('Developer');

  await modal.getByRole('button', { name: 'Cancel' }).click();

  await expect.element(getDiscardConfirmation(screen)).toBeVisible();
  await expectStaysOpen(modal);
});

it('closes the form on "Discard", returning focus to the button that opened it', async () => {
  const { screen, modal, opener } = await renderCreateModalFromList();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');
  await userEvent.keyboard('{Escape}');
  const confirmation = getDiscardConfirmation(screen);

  await confirmation.getByRole('button', { name: 'Discard' }).click();

  await expect.element(confirmation).not.toBeInTheDocument();
  await expect.element(modal).not.toBeInTheDocument();
  await expect.element(opener).toHaveFocus();
});

it('starts afresh after "Discard"', async () => {
  const { screen, modal, opener } = await renderCreateModalFromList();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');
  await userEvent.keyboard('{Escape}');
  await getDiscardConfirmation(screen)
    .getByRole('button', { name: 'Discard' })
    .click();
  await expect.element(modal).not.toBeInTheDocument();

  await opener.click();

  await expect
    .element(getCreateModal(screen).getByRole('textbox', { name: 'Company' }))
    .toHaveValue('');
});

it('closes an unchanged form on Escape without asking', async () => {
  const { screen, modal } = await renderCreateModalFromList();

  await userEvent.keyboard('{Escape}');

  await expect.element(modal).not.toBeInTheDocument();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('closes an unchanged form with the close button without asking', async () => {
  const { screen, modal } = await renderCreateModalFromList();

  await modal.getByRole('button', { name: 'Close' }).click();

  await expect.element(modal).not.toBeInTheDocument();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('counts a field changed and changed back as unchanged', async () => {
  const { screen, modal } = await renderCreateModalFromList();
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('Globex');
  await company.fill('');

  await userEvent.keyboard('{Escape}');

  await expect.element(modal).not.toBeInTheDocument();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('asks on the back button with unsaved changes, staying on the page, and "Keep editing" returns to the form as it was', async () => {
  const { screen, modal } = await renderEditModalFromList();
  const company = modal.getByRole('textbox', { name: 'Company' });
  await company.fill('Acme Corp');

  screen.router.history.back();

  const confirmation = getDiscardConfirmation(screen);
  await expect.element(confirmation).toBeVisible();
  expect(screen.router.state.location.pathname).toBe(
    `/job-applications/${ACME.id}`,
  );
  await confirmation.getByRole('button', { name: 'Keep editing' }).click();
  await expect.element(confirmation).not.toBeInTheDocument();
  await expectStaysOpen(modal);
  await expect.element(company).toHaveValue('Acme Corp');
  expect(screen.router.state.location.pathname).toBe(
    `/job-applications/${ACME.id}`,
  );
});

it('goes back on "Discard" after the back button', async () => {
  const { screen, modal } = await renderEditModalFromList();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp');
  screen.router.history.back();
  const confirmation = getDiscardConfirmation(screen);
  const navigated = nextResolvedLocation(screen.router);

  await confirmation.getByRole('button', { name: 'Discard' }).click();

  expect((await navigated).href).toBe('/');
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(modal.query()).toBeNull();
  await expect.element(confirmation).not.toBeInTheDocument();
});

it('asks once when the back button is pressed while the form already asks, and goes back on "Discard"', async () => {
  const { screen, modal } = await renderEditModalFromList();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp');
  await userEvent.keyboard('{Escape}');
  const confirmation = getDiscardConfirmation(screen);
  await expect.element(confirmation).toBeVisible();

  screen.router.history.back();

  await expectStaysOpen(confirmation);
  expect(confirmation.all()).toHaveLength(1);
  const navigated = nextResolvedLocation(screen.router);
  await confirmation.getByRole('button', { name: 'Discard' }).click();
  expect((await navigated).href).toBe('/');
  await expect.element(confirmation).not.toBeInTheDocument();
});

it('goes back without asking from an unchanged form', async () => {
  const { screen } = await renderEditModalFromList();
  const navigated = nextResolvedLocation(screen.router);

  screen.router.history.back();

  expect((await navigated).href).toBe('/');
  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('goes to log in without asking when the User logs out in another tab while the form has unsaved changes', async () => {
  const otherTab = openOtherTab();
  const { screen, modal } = await renderCreateModalFromList();
  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');

  await otherTab.logOut();

  await expect
    .element(screen.getByRole('heading', { level: 1, name: 'Log in' }))
    .toBeVisible();
  expect(modal.query()).toBeNull();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('leaves for the list without asking when switching back to the tab finds the Job Application being edited deleted', async () => {
  let isDeleted = false;
  const screen = await renderRoute({
    url: `/job-applications/${ACME.id}`,
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersJobApplications(pageOf({ content: [] })),
      http.get('/api/job-applications/{id}', ({ response }) =>
        isDeleted
          ? response(404).json(ACME_NOT_FOUND, { headers: problemHeaders })
          : response(200).json(ACME),
      ),
    ],
  });
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp');
  isDeleted = true;

  switchBackToTab();

  await expect.element(screen.getByRole('heading', LIST_HEADING)).toBeVisible();
  expect(screen.router.state.location.href).toBe('/');
  expect(modal.query()).toBeNull();
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
});

it('closes the form on "Discard" after the back button when back stays on the list', async () => {
  const screen = await renderRoute({
    url: '/',
    handlers: [answersRefresh, answersCurrentUser, answersAcmeList],
    shouldUseBrowserHistory: true,
  });
  await screen.router.navigate({ href: '/?status=interview' });
  await screen.getByRole('button', { name: 'New job application' }).click();
  const modal = getCreateModal(screen);
  await modal.getByRole('textbox', { name: 'Company' }).fill('Globex');
  screen.router.history.back();
  const navigated = nextResolvedLocation(screen.router);

  await getDiscardConfirmation(screen)
    .getByRole('button', { name: 'Discard' })
    .click();

  expect((await navigated).href).toBe('/');
  await expect.element(modal).not.toBeInTheDocument();
});

it('stays on the page without asking when the back button is pressed while saving', async () => {
  const { answerAllowed, allowAnswer } = holdsAnswer();
  const screen = await renderRoute({
    url: '/',
    handlers: [
      answersRefresh,
      answersCurrentUser,
      answersAcmeList,
      answersAcme,
      http.put('/api/job-applications/{id}', async ({ response }) => {
        await answerAllowed;
        return response(200).json({ ...ACME, company: 'Acme Corp' });
      }),
    ],
    shouldUseBrowserHistory: true,
  });
  await screen.getByRole('link', { name: /^Acme/ }).click();
  await screen.getByRole('button', { name: 'Edit', exact: true }).click();
  const modal = getEditModal(screen);
  await modal.getByRole('textbox', { name: 'Company' }).fill('Acme Corp');
  const save = modal.getByRole('button', { name: 'Save changes' });
  await save.click();
  await expect.element(save).toHaveAttribute('aria-busy', 'true');

  screen.router.history.back();

  await expectStaysOpen(modal);
  expect(getDiscardConfirmation(screen).all()).toHaveLength(0);
  expect(screen.router.state.location.pathname).toBe(
    `/job-applications/${ACME.id}`,
  );
  allowAnswer();
  await expect.element(modal).not.toBeInTheDocument();
});
