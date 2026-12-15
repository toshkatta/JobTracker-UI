import { NO_BREAK_SPACE } from '../../src/shared/text/characters.ts';
import { noInvisibleCharacters } from './noInvisibleCharacters.js';
import { ruleTester } from './ruleTester.js';

const ZERO_WIDTH_SPACE = '\u200B';

ruleTester.run('no-invisible-characters', noInvisibleCharacters, {
  valid: [
    "const amount = '55 000';",
    "const space = '\\u00A0';",
    `const amount = \`55\${NO_BREAK_SPACE}000\`;`,
  ],
  invalid: [
    {
      code: `const amount = '55${NO_BREAK_SPACE}000';`,
      errors: [{ messageId: 'invisible', data: { code: '00A0' } }],
    },
    {
      code: `// a${ZERO_WIDTH_SPACE}b\nconst a = 1;`,
      errors: [{ messageId: 'invisible', data: { code: '200B' }, line: 1 }],
    },
  ],
});
