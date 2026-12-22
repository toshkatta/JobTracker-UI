import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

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
