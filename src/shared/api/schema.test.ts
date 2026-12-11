import { expectTypeOf, it } from 'vitest';

import type { components } from './schema.d.ts';

type InvalidCredentialsProblem =
  components['schemas']['InvalidCredentialsProblem'];

// Fixtures rely on the schema fixing each problem's title and status as
// literals; if a regeneration widens them, these fail type checking.
it('fixes a problem body’s title, status and fixed detail as literals', () => {
  expectTypeOf<{
    title: 'Authentication failed';
    status: 401;
    detail: 'Invalid email or password';
  }>().toExtend<InvalidCredentialsProblem>();

  expectTypeOf<{
    title: 'Invalid credentials';
    status: 401;
    detail: 'Invalid email or password';
  }>().not.toExtend<InvalidCredentialsProblem>();
  expectTypeOf<{
    title: 'Authentication failed';
    status: 400;
    detail: 'Invalid email or password';
  }>().not.toExtend<InvalidCredentialsProblem>();
  expectTypeOf<{
    title: 'Authentication failed';
    status: 401;
    detail: 'Email or password is incorrect';
  }>().not.toExtend<InvalidCredentialsProblem>();
});
