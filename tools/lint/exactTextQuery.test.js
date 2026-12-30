import { exactTextQuery } from './exactTextQuery.js';
import { ruleTester } from './ruleTester.js';

const inexactText = { messageId: 'inexactText' };

ruleTester.run('exact-text-query', exactTextQuery, {
  valid: [
    "screen.getByText('Saved.', { exact: true });",
    'screen.getByText(/^Saved/);',
    "screen.getByRole('banner').getByText('Saved.');",
    "screen.getByRole('button', { name: 'Save' });",
  ],
  invalid: [
    { code: "screen.getByText('Saved.');", errors: [inexactText] },
    { code: 'page.getByText(MESSAGE);', errors: [inexactText] },
    {
      code: "screen.getByText('Saved.', { exact: false });",
      errors: [inexactText],
    },
  ],
});
