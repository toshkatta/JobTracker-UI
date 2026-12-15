import { getterPrefix } from './getterPrefix.js';
import { ruleTester } from './ruleTester.js';

const readPrefix = { messageId: 'readPrefix' };

ruleTester.run('getter-prefix', getterPrefix, {
  valid: [
    'function getToken() { return 1; }',
    'function loadPage() { start(); }',
    'const readFile = () => { save(); };',
  ],
  invalid: [
    { code: 'function readToken() { return 1; }', errors: [readPrefix] },
    { code: 'const loadPage = () => 1;', errors: [readPrefix] },
  ],
});
