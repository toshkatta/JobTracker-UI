// The repo's own oxlint rules, each enforcing a line of CODING_STANDARDS.md.
import { booleanPrefix } from './booleanPrefix.js';
import { oneExportedComponent } from './oneExportedComponent.js';

export default {
  meta: { name: 'jobtracker' },
  rules: {
    'boolean-prefix': booleanPrefix,
    'one-exported-component': oneExportedComponent,
  },
};
