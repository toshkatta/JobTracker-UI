import { noBranchingChains } from './noBranchingChains.js';
import { ruleTester } from './ruleTester.js';

const branchingChain = { messageId: 'branchingChain' };

ruleTester.run('no-branching-chains', noBranchingChains, {
  valid: ['if (a) {} else {}', 'if (a) {} else { if (b) {} }'],
  invalid: [
    { code: 'switch (a) {}', errors: [branchingChain] },
    {
      code: 'if (a) {} else if (b) {} else if (c) {}',
      errors: [branchingChain],
    },
  ],
});
