// The repo's own oxlint rules, each enforcing a line of CODING_STANDARDS.md or
// docs/testing.md.
import { booleanPrefix } from './booleanPrefix.js';
import { commentLength } from './commentLength.js';
import { exactTextQuery } from './exactTextQuery.js';
import { getterPrefix } from './getterPrefix.js';
import { noBranchingChains } from './noBranchingChains.js';
import { noInvisibleCharacters } from './noInvisibleCharacters.js';
import { oneExportedComponent } from './oneExportedComponent.js';
import { registerBeforeController } from './registerBeforeController.js';
import { setupAboveTests } from './setupAboveTests.js';
import { stepdown } from './stepdown.js';
import { wrappedLibraries } from './wrappedLibraries.js';

export default {
  meta: { name: 'jobtracker' },
  rules: {
    'boolean-prefix': booleanPrefix,
    'comment-length': commentLength,
    'exact-text-query': exactTextQuery,
    'getter-prefix': getterPrefix,
    'no-branching-chains': noBranchingChains,
    'no-invisible-characters': noInvisibleCharacters,
    'one-exported-component': oneExportedComponent,
    'register-before-controller': registerBeforeController,
    'setup-above-tests': setupAboveTests,
    stepdown,
    'wrapped-libraries': wrappedLibraries,
  },
};
