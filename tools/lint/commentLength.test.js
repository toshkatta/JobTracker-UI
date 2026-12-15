import { commentLength } from './commentLength.js';
import { ruleTester } from './ruleTester.js';

ruleTester.run('comment-length', commentLength, {
  valid: [
    '// One line.\nconst a = 1;',
    '// Two\n// lines.\nconst a = 1;',
    '// Separate.\nconst a = 1;\n// Comments.\nconst b = 2;',
  ],
  invalid: [
    {
      code: '// Three\n// line\n// comment.\nconst a = 1;',
      errors: [{ messageId: 'tooLong', data: { lines: 3, max: 2 } }],
    },
    {
      code: '/* Three\n   line\n   comment. */\nconst a = 1;',
      errors: [{ messageId: 'tooLong' }],
    },
  ],
});
