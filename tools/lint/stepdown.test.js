import { ruleTester } from './ruleTester.js';
import { stepdown } from './stepdown.js';

const tsx = { filename: 'src/Example.tsx' };

ruleTester.run('stepdown', stepdown, {
  valid: [
    'export function page() { return helper(); }\nfunction helper() {}',
    'function helper() {}\nhelper();',
    {
      ...tsx,
      code: 'export function Page() { return <Row />; }\nfunction Row() {}',
    },
  ],
  invalid: [
    {
      code: 'function helper() {}\nexport function page() { return helper(); }',
      errors: [{ messageId: 'helperAboveCaller', data: { name: 'helper' } }],
    },
    {
      ...tsx,
      code: 'function Row() {}\nexport function Page() { return <Row />; }',
      errors: [{ messageId: 'helperAboveCaller', data: { name: 'Row' } }],
    },
  ],
});
