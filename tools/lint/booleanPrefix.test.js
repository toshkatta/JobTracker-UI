import { booleanPrefix } from './booleanPrefix.js';
import { ruleTester } from './ruleTester.js';

const missingPrefix = { messageId: 'missingPrefix' };
const tsx = { filename: 'src/Example.tsx' };

ruleTester.run('boolean-prefix', booleanPrefix, {
  valid: [
    { ...tsx, code: 'type Props = { isOpen?: boolean };' },
    { ...tsx, code: 'const [isBusy, setIsBusy] = useState(false);' },
    { ...tsx, code: 'const hasItems = count > 0;' },
    { ...tsx, code: 'const count = items.length;' },
    {
      ...tsx,
      code: 'type Props = { disabled?: boolean };',
      options: [{ allow: ['disabled'] }],
    },
  ],
  invalid: [
    {
      ...tsx,
      code: 'type Props = { open?: boolean };',
      errors: [missingPrefix],
    },
    {
      ...tsx,
      code: 'function f(loading: boolean) {}',
      errors: [missingPrefix],
    },
    {
      ...tsx,
      code: 'const [busy, setBusy] = useState(false);',
      errors: [missingPrefix],
    },
    { ...tsx, code: 'const ready = count > 0;', errors: [missingPrefix] },
    {
      ...tsx,
      code: 'function f({ open = false }) {}',
      errors: [missingPrefix],
    },
  ],
});
