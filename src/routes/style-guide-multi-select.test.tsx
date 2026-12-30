import { expect, it } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';

import { holdClosing } from '@/test/animations.ts';
import { expectStaysOpen } from '@/test/modals.ts';
import { renderRoute } from '@/test/renderRoute.tsx';

type Screen = Awaited<ReturnType<typeof renderRoute>>;

async function renderMultiSelectState(state: string) {
  const screen = await renderRoute({ url: '/style-guide' });
  const group = screen
    .getByRole('region', { name: 'Multi-select' })
    .getByRole('group', { name: state });
  return {
    screen,
    group,
    trigger: group.getByRole('button', { name: 'Size' }),
  };
}

function getPopup(screen: Screen) {
  return screen.getByRole('dialog', { name: 'Size' });
}

// `userEvent.keyboard` releases a key held from an earlier call before pressing
// it, so a later call can't send a repeat.
function repeatEnter(target: Locator) {
  target.element().dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Enter',
      repeat: true,
      bubbles: true,
      cancelable: true,
    }),
  );
}

async function openWithArrowDown(state: string) {
  const { screen, group, trigger } = await renderMultiSelectState(state);
  await expect.element(trigger).toBeVisible();
  trigger.element().focus();
  await userEvent.keyboard('{ArrowDown}');
  const popup = getPopup(screen);
  await expect
    .element(popup.getByRole('checkbox', { name: 'Small' }))
    .toHaveFocus();
  return { popup, trigger, applied: group.getByRole('status') };
}

// The ways to close the popup without applying its draft.
const discards = {
  Cancel: async (screen: Screen) => {
    await getPopup(screen).getByRole('button', { name: 'Cancel' }).click();
  },
  Escape: async () => {
    await userEvent.keyboard('{Escape}');
  },
  'a click outside': async (screen: Screen) => {
    // The open popup covers the page, so the click lands on its cover.
    await screen
      .getByRole('heading', { name: 'Style guide' })
      .click({ force: true });
  },
};

it('names the trigger by its label and reads the placeholder, the one chosen option or the count', async () => {
  const screen = await renderRoute({ url: '/style-guide' });
  const states = screen.getByRole('region', { name: 'Multi-select' });
  const getTrigger = (state: string) =>
    states
      .getByRole('group', { name: state })
      .getByRole('button', { name: 'Size' });

  await expect.element(getTrigger('None chosen')).toHaveTextContent('Any size');
  await expect.element(getTrigger('One chosen')).toHaveTextContent('Medium');
  await expect
    .element(getTrigger('Several chosen'))
    .toHaveTextContent('2 sizes');
});

it('opens with focus on the first checkbox, and ticking changes nothing until Apply', async () => {
  const { screen, group, trigger } =
    await renderMultiSelectState('None chosen');

  await trigger.click();
  const popup = getPopup(screen);
  await expect
    .element(popup.getByRole('checkbox', { name: 'Small' }))
    .toHaveFocus();
  await popup.getByRole('checkbox', { name: 'Large' }).click();
  await popup.getByRole('checkbox', { name: 'Small' }).click();

  await expect.element(trigger).toHaveTextContent('Any size');
  await expect.element(group.getByRole('status')).not.toBeInTheDocument();
});

it("applies the ticked options in the options' order, closes and returns focus to the trigger", async () => {
  const { screen, group, trigger } =
    await renderMultiSelectState('None chosen');
  await trigger.click();
  const popup = getPopup(screen);
  await popup.getByRole('checkbox', { name: 'Large' }).click();
  await popup.getByRole('checkbox', { name: 'Small' }).click();

  await popup.getByRole('button', { name: 'Apply' }).click();

  await expect.element(popup).not.toBeInTheDocument();
  await expect
    .element(group.getByRole('status'))
    .toHaveTextContent('Applied: small, large');
  await expect.element(trigger).toHaveTextContent('2 sizes');
  await expect.element(trigger).toHaveFocus();
});

it('keeps every option when all of them are ticked', async () => {
  const { screen, group, trigger } = await renderMultiSelectState('One chosen');
  await trigger.click();
  const popup = getPopup(screen);
  await popup.getByRole('checkbox', { name: 'Small' }).click();
  await popup.getByRole('checkbox', { name: 'Large' }).click();

  await popup.getByRole('button', { name: 'Apply' }).click();

  await expect
    .element(group.getByRole('status'))
    .toHaveTextContent('Applied: small, medium, large');
  await expect.element(trigger).toHaveTextContent('3 sizes');
});

it.each(Object.entries(discards))(
  'throws the draft away on %s, and reopens with what is applied',
  async (_, discard) => {
    const { screen, group, trigger } =
      await renderMultiSelectState('One chosen');
    await trigger.click();
    await getPopup(screen).getByRole('checkbox', { name: 'Small' }).click();

    await discard(screen);

    await expect.element(getPopup(screen)).not.toBeInTheDocument();
    await expect.element(trigger).toHaveTextContent('Medium');
    await expect.element(group.getByRole('status')).not.toBeInTheDocument();
    await trigger.click();
    const popup = getPopup(screen);
    await expect
      .element(popup.getByRole('checkbox', { name: 'Small' }))
      .not.toBeChecked();
    await expect
      .element(popup.getByRole('checkbox', { name: 'Medium' }))
      .toBeChecked();
  },
);

it('returns focus to the trigger when Escape closes the popup', async () => {
  const { screen, trigger } = await renderMultiSelectState('One chosen');
  await trigger.click();
  await expect.element(getPopup(screen)).toBeVisible();

  await userEvent.keyboard('{Escape}');

  await expect.element(getPopup(screen)).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

it('unticks every box on Clear without applying or closing', async () => {
  const { screen, group, trigger } =
    await renderMultiSelectState('Several chosen');
  await trigger.click();
  const popup = getPopup(screen);

  await popup.getByRole('button', { name: 'Clear' }).click();

  await expect.element(popup).toBeVisible();
  for (const checkbox of popup.getByRole('checkbox').all()) {
    await expect.element(checkbox).not.toBeChecked();
  }
  await expect.element(trigger).toHaveTextContent('2 sizes');
  await expect.element(group.getByRole('status')).not.toBeInTheDocument();
});

it('opens from the keyboard, ticks with Space and moves through the checkboxes and buttons with Tab', async () => {
  const { screen, group, trigger } =
    await renderMultiSelectState('None chosen');
  trigger.element().focus();

  await userEvent.keyboard('{Enter}');
  const popup = getPopup(screen);
  await expect
    .element(popup.getByRole('checkbox', { name: 'Small' }))
    .toHaveFocus();
  await userEvent.keyboard(' ');
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await expect
    .element(popup.getByRole('button', { name: 'Clear' }))
    .toHaveFocus();
  await userEvent.tab();
  await userEvent.tab();
  await expect
    .element(popup.getByRole('button', { name: 'Apply' }))
    .toHaveFocus();
  await userEvent.keyboard('{Enter}');

  await expect
    .element(group.getByRole('status'))
    .toHaveTextContent('Applied: small');
  await expect.element(trigger).toHaveFocus();
});

it("ticks an option on a click at the far end of its row, as in the select's list", async () => {
  const { screen, trigger } = await renderMultiSelectState('None chosen');
  await trigger.click();
  const popup = getPopup(screen);
  const row = popup.getByRole('listitem').first();
  await expect.element(row).toBeVisible();

  await userEvent.click(row, {
    position: { x: row.element().clientWidth - 4, y: 10 },
  });

  await expect
    .element(popup.getByRole('checkbox', { name: 'Small' }))
    .toBeChecked();
});

it('opens on ↓, moves between the options with ↓ and ↑, and stops at the first and the last', async () => {
  const { popup } = await openWithArrowDown('None chosen');
  const getOption = (name: string) => popup.getByRole('checkbox', { name });

  await userEvent.keyboard('{ArrowUp}');
  await expect.element(getOption('Small')).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(getOption('Medium')).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(getOption('Large')).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(getOption('Large')).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(getOption('Medium')).toHaveFocus();
});

it.each([
  {
    case: 'the option it is on, beside what was chosen, with nothing changed',
    state: 'One chosen',
    keys: '{Enter}',
    result: 'small, medium',
  },
  {
    case: 'the same choice on an option already ticked, with nothing changed',
    state: 'One chosen',
    keys: '{ArrowDown}{Enter}',
    result: 'medium',
  },
  {
    case: 'only what is ticked once an option was ticked',
    state: 'None chosen',
    keys: ' {ArrowDown}{ArrowDown}{Enter}',
    result: 'small',
  },
  {
    case: 'only what is ticked once an option was unticked',
    state: 'Several chosen',
    keys: ' {Enter}',
    result: 'large',
  },
  {
    case: 'nothing once an option was ticked and unticked again',
    state: 'None chosen',
    keys: '  {Enter}',
    result: 'none',
  },
])('applies $case, on Enter', async ({ state, keys, result }) => {
  const { popup, trigger, applied } = await openWithArrowDown(state);

  await userEvent.keyboard(keys);

  await expect.element(popup).not.toBeInTheDocument();
  await expect.element(applied).toHaveTextContent(`Applied: ${result}`);
  await expect.element(trigger).toHaveFocus();
});

it.each([
  { state: 'Several chosen', result: 'none' },
  { state: 'None chosen', result: 'small' },
])(
  'counts Clear as a change only when it unticks something ($state)',
  async ({ state, result }) => {
    const { popup, applied } = await openWithArrowDown(state);
    await popup.getByRole('button', { name: 'Clear' }).click();
    popup.getByRole('checkbox', { name: 'Small' }).element().focus();

    await userEvent.keyboard('{Enter}');

    await expect.element(applied).toHaveTextContent(`Applied: ${result}`);
  },
);

it('applies nothing while the Enter that opened the list is held down', async () => {
  const { popup, applied } = await openWithArrowDown('None chosen');

  repeatEnter(popup.getByRole('checkbox', { name: 'Small' }));

  await expectStaysOpen(popup);
  await expect.element(applied).not.toBeInTheDocument();
});

it('presses Clear, Cancel and Apply on Enter, and does nothing there on the arrows', async () => {
  const { popup, trigger, applied } = await openWithArrowDown('Several chosen');
  const getButton = (name: string) => popup.getByRole('button', { name });
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Tab}');
  await expect.element(getButton('Clear')).toHaveFocus();

  await userEvent.keyboard('{ArrowUp}{ArrowDown}');
  await expect.element(getButton('Clear')).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  for (const checkbox of popup.getByRole('checkbox').all()) {
    await expect.element(checkbox).not.toBeChecked();
  }
  await expectStaysOpen(popup);

  await userEvent.keyboard('{Tab}{ArrowUp}{ArrowDown}');
  await expect.element(getButton('Cancel')).toHaveFocus();
  await userEvent.keyboard('{Tab}{ArrowUp}{ArrowDown}');
  await expect.element(getButton('Apply')).toHaveFocus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Enter}');

  await expect.element(popup).not.toBeInTheDocument();
  await expect.element(trigger).toHaveTextContent('2 sizes');
  await expect.element(applied).not.toBeInTheDocument();
});

it.each(['the option', 'Apply'])(
  'applies nothing on Enter on %s once Escape has started closing the list',
  async (focused) => {
    const { popup, trigger, applied } = await openWithArrowDown('None chosen');
    await userEvent.keyboard(' ');
    if (focused === 'Apply') {
      popup.getByRole('button', { name: 'Apply' }).element().focus();
    }
    const { expectClosingHeld, finishClosing } = await holdClosing(popup);
    await userEvent.keyboard('{Escape}');
    await expectClosingHeld();

    await userEvent.keyboard('{Enter}');

    finishClosing();
    await expect.element(popup).not.toBeInTheDocument();
    await expect.element(trigger).toHaveTextContent('Any size');
    await expect.element(applied).not.toBeInTheDocument();
  },
);

it('stays closed while the Enter that applied is held down', async () => {
  const { popup, trigger, applied } = await openWithArrowDown('None chosen');

  let repeatsOnTrigger = 0;
  trigger.element().addEventListener('keydown', () => {
    repeatsOnTrigger += 1;
  });

  // Enough repeats to outlast the closing animation, when the focus returns to
  // the trigger.
  await userEvent.keyboard('{Enter>1000}{/Enter}');

  expect(repeatsOnTrigger).toBeGreaterThan(0);
  await expect.element(applied).toHaveTextContent('Applied: small');
  await expect.element(popup).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

it('goes to the first option on ↓ after a press on a plain part of the list', async () => {
  const { popup } = await openWithArrowDown('None chosen');
  await userEvent.click(popup, { position: { x: 20, y: 2 } });
  await expect.element(popup).toHaveFocus();

  await userEvent.keyboard('{ArrowDown}');

  await expect
    .element(popup.getByRole('checkbox', { name: 'Small' }))
    .toHaveFocus();
});
