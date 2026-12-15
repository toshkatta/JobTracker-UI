// oxlint's rule tester, reporting through Vitest. The working directory is the
// repo root, so a test case's filename reads like a path in the repo.
import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

RuleTester.describe = describe;
RuleTester.it = it;

export const ruleTester = new RuleTester({ cwd: process.cwd() });
