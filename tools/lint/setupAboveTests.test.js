import { ruleTester } from './ruleTester.js';
import { setupAboveTests } from './setupAboveTests.js';

const setupBelowTest = { messageId: 'setupBelowTest' };

ruleTester.run('setup-above-tests', setupAboveTests, {
  valid: [
    'const user = {};\nbeforeEach(() => {});\nit("works", () => {});',
    'describe("list", () => {});\nit("works", () => {});',
  ],
  invalid: [
    {
      code: 'it("works", () => {});\nconst user = {};',
      errors: [setupBelowTest],
    },
    {
      code: 'it.each([1])("works", () => {});\nbeforeEach(() => {});',
      errors: [setupBelowTest],
    },
  ],
});
