import { expectTypeOf, it } from 'vitest';

import type { components } from './schema.d.ts';

type InvalidCredentialsProblem =
  components['schemas']['InvalidCredentialsProblem'];

// Test fakes rely on the generated schema fixing each problem's title, status
// and fixed detail as literals. If a regeneration ever widens them to string
// and number, every error fixture stops being checked without a sound; these
// assertions then fail type checking.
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
