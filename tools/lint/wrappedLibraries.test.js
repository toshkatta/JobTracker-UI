import { ruleTester } from './ruleTester.js';
import { wrappedLibraries } from './wrappedLibraries.js';

const options = [
  {
    direct: ['react'],
    wrapped: { 'date-fns': ['src/shared/time/instants.ts'] },
    testTools: ['vitest'],
  },
];
const importsDateFns = "import { format } from 'date-fns';";

ruleTester.run('wrapped-libraries', wrappedLibraries, {
  valid: [
    { code: "import { useState } from 'react';", options },
    {
      code: "import { a } from './a.ts';\nimport { b } from '@/b.ts';",
      options,
    },
    { code: importsDateFns, filename: 'src/shared/time/instants.ts', options },
    {
      code: "import { it } from 'vitest';",
      filename: 'src/a.test.ts',
      options,
    },
  ],
  invalid: [
    {
      code: importsDateFns,
      filename: 'src/features/list/domain/dates.ts',
      options,
      errors: [{ messageId: 'outsideWrapper' }],
    },
    {
      code: "import { it } from 'vitest';",
      filename: 'src/a.ts',
      options,
      errors: [{ messageId: 'outsideTests' }],
    },
    {
      code: "const zod = await import('zod/mini');",
      filename: 'src/a.ts',
      options,
      errors: [{ messageId: 'unplaced', data: { name: 'zod' } }],
    },
  ],
});
