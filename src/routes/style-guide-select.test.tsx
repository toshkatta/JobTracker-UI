import { expect, it, onTestFinished } from 'vitest';
import { commands, userEvent, type Locator } from 'vitest/browser';

import { holdClosing, waitForOpening } from '@/test/animations.ts';
import { renderRoute } from '@/test/renderRoute.tsx';
import { getSelectPopup } from '@/test/selectList.ts';

async function renderSelectState(state: string) {
  const screen = await renderRoute({ url: '/style-guide' });
  const group = screen
    .getByRole('region', { name: 'Select' })
    .getByRole('group', { name: state });
  await expect.element(group).toBeVisible();
  return { screen, group };
}

async function openAndMoveToLarge() {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  trigger.element().focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Medium' }))
    .toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Large' }))
    .toHaveFocus();
  return {
    trigger,
    listbox: screen.getByRole('listbox'),
    popup: getSelectPopup(screen),
  };
}

type OpenSelect = Awaited<ReturnType<typeof openAndMoveToLarge>>;

async function actWhileClosing({
  select: { popup, listbox },
  closingKey,
  act,
}: {
  select: OpenSelect;
  closingKey: string;
  act: () => Promise<void>;
}) {
  const { expectClosingHeld, finishClosing } = await holdClosing(popup);
  await userEvent.keyboard(closingKey);
  await expectClosingHeld();
  await act();
  finishClosing();
  await expect.element(listbox).not.toBeInTheDocument();
}

// Counts each time the list opens, even when it closes again at once.
function countOpenings(trigger: Locator) {
  const openings = { count: 0 };
  const observer = new MutationObserver(() => {
    if (trigger.element().getAttribute('aria-expanded') === 'true') {
      openings.count += 1;
    }
  });
  observer.observe(trigger.element(), { attributeFilter: ['aria-expanded'] });
  onTestFinished(() => observer.disconnect());
  return openings;
}

it('names the select by its label and shows the chosen option', async () => {
  const { group } = await renderSelectState('Filled');

  await expect
    .element(group.getByRole('combobox', { name: 'Size' }))
    .toHaveTextContent('Medium');
});

it('opens on click, and picking an option shows it and closes the list', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });

  await trigger.click();
  await screen.getByRole('option', { name: 'Large' }).click();

  await expect.element(trigger).toHaveTextContent('Large');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
});

it('opens with the keyboard, jumps to a typed match and picks it with Enter', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await trigger.element().focus();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await userEvent.keyboard('l');
  await userEvent.keyboard('{Enter}');

  await expect.element(trigger).toHaveTextContent('Large');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

it('opens with Space, and Escape closes only the list and keeps focus on the trigger', async () => {
  const { screen, group } = await renderSelectState('Filled');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await trigger.element().focus();

  await userEvent.keyboard(' ');
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await userEvent.keyboard('{Escape}');

  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveTextContent('Medium');
});

it('never offers the placeholder as an option', async () => {
  const { screen, group } = await renderSelectState('Empty');
  const trigger = group.getByRole('combobox', { name: 'Size' });
  await expect.element(trigger).toHaveTextContent('Choose a size');

  await trigger.click();

  await expect
    .element(screen.getByRole('option', { name: 'Small' }))
    .toBeVisible();
  await expect
    .element(screen.getByRole('option', { name: 'Choose a size' }))
    .not.toBeInTheDocument();
});

it('opens with the selected option in view, marked selected and in its place', async () => {
  const { screen, group } = await renderSelectState('Long list');

  await group.getByRole('combobox', { name: 'Start time' }).click();

  const options = screen.getByRole('option');
  await expect.element(options.nth(9)).toHaveAccessibleName('09:00');
  await expect.element(options.nth(9)).toHaveAttribute('aria-selected', 'true');
  await expect.element(options.nth(9)).toBeInViewport();
});

it('marks the option the arrow keys reach by its highlight alone, with no outline', async () => {
  const { screen, group } = await renderSelectState('Filled');
  group.getByRole('combobox', { name: 'Size' }).element().focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(screen.getByRole('option', { name: 'Medium' }))
    .toHaveFocus();

  await userEvent.keyboard('{ArrowDown}');

  const option = screen.getByRole('option', { name: 'Large' });
  await expect.element(option).toHaveFocus();
  await expect.element(option).toHaveStyle({ outlineStyle: 'none' });
});

it.each([
  { name: 'Enter', key: '{Enter}' },
  { name: 'Space', key: ' ' },
  { name: 'a letter', key: 'l' },
])(
  'keeps the value on $name once Escape has started closing the list',
  async ({ key }) => {
    const select = await openAndMoveToLarge();

    await actWhileClosing({
      select,
      closingKey: '{Escape}',
      act: () => userEvent.keyboard(key),
    });

    await expect.element(select.trigger).toHaveTextContent('Medium');
    await expect.element(select.trigger).toHaveFocus();
  },
);

it('keeps the value on Enter while the list fades out with reduced motion', async () => {
  await commands.emulateReducedMotion('reduce');
  onTestFinished(() => commands.emulateReducedMotion(null));
  const select = await openAndMoveToLarge();

  await actWhileClosing({
    select,
    closingKey: '{Escape}',
    act: () => userEvent.keyboard('{Enter}'),
  });

  await expect.element(select.trigger).toHaveTextContent('Medium');
});

it('keeps the option just picked when a letter is typed while the list closes', async () => {
  const select = await openAndMoveToLarge();

  await actWhileClosing({
    select,
    closingKey: '{Enter}',
    act: () => userEvent.keyboard('s'),
  });

  await expect.element(select.trigger).toHaveTextContent('Large');
});

it('picks a match typed on the closed field, and opens again on Enter, once Escape has closed the list', async () => {
  const { trigger, listbox } = await openAndMoveToLarge();
  await userEvent.keyboard('{Escape}');
  await expect.element(listbox).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();

  await userEvent.keyboard('s');
  await expect.element(trigger).toHaveTextContent('Small');
  await expect.element(listbox).not.toBeInTheDocument();

  await userEvent.keyboard('{Enter}');
  await expect.element(listbox).toBeVisible();
});

it.each([
  { name: 'pressed after Escape', keys: '{Escape}', value: 'Medium' },
  { name: 'that picked an option', keys: '', value: 'Large' },
])(
  'never opens the list again while the Enter $name is held down',
  async ({ keys, value }) => {
    const { trigger, listbox, popup } = await openAndMoveToLarge();
    // Escape pressed before the list starts to open removes it at once. Enter
    // would then be a new press on the trigger, and open it.
    await waitForOpening(popup);
    const openings = countOpenings(trigger);
    let repeatsOnTrigger = 0;
    trigger.element().addEventListener('keydown', (event) => {
      if (event instanceof KeyboardEvent && event.repeat) {
        repeatsOnTrigger += 1;
      }
    });

    // Enough repeats to outlast the closing animation. The focus then returns to
    // the trigger.
    await userEvent.keyboard(`${keys}{Enter>1000}{/Enter}`);

    expect(repeatsOnTrigger).toBeGreaterThan(0);
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(trigger).toHaveTextContent(value);
    expect(openings.count).toBe(0);
  },
);
