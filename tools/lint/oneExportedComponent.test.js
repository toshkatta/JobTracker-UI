import { oneExportedComponent } from './oneExportedComponent.js';
import { ruleTester } from './ruleTester.js';

const tsx = { filename: 'src/Example.tsx' };

ruleTester.run('one-exported-component', oneExportedComponent, {
  valid: [
    { ...tsx, code: 'export function Card() {}\nfunction Row() {}' },
    {
      ...tsx,
      code: 'export function Card() {}\nexport const CARD_LABEL = "Card";',
    },
  ],
  invalid: [
    {
      ...tsx,
      code: 'export function Card() {}\nexport const Row = () => null;',
      errors: [{ messageId: 'extraComponent', data: { name: 'Row' } }],
    },
    {
      ...tsx,
      code: 'function Card() {}\nconst Row = memo(() => null);\nexport { Card, Row };',
      errors: [{ messageId: 'extraComponent', data: { name: 'Row' } }],
    },
  ],
});
