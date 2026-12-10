import { describe, expect, it } from 'vitest';

import { isSafeReturnPath, loginSearchFor } from './returnPath.ts';

describe('isSafeReturnPath', () => {
  it.each([
    '/',
    '/logout',
    '/?status=interview',
    '/?status=interview&page=2#notes',
    '/job-applications/0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2d',
  ])('accepts the same-origin relative path %s', (path) => {
    expect(isSafeReturnPath(path)).toBe(true);
  });

  it.each([
    ['an absolute URL', 'https://evil.example/'],
    ['a protocol-relative URL', '//evil.example/'],
    ['a backslash after the slash', '/\\evil.example/'],
    ['two backslashes', '\\\\evil.example/'],
    ['a tab between the slashes', '/\t/evil.example/'],
    ['a newline between the slashes', '/\n/evil.example/'],
    ['a dot segment before the slashes', '/.//evil.example/'],
    ['a parent segment before the slashes', '/a/..//evil.example/'],
    ['an uppercase scheme', 'HTTPS://evil.example/'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a data: URL', 'data:text/html,<script>alert(1)</script>'],
    ['a path without a leading slash', 'evil.example/'],
    ['an empty string', ''],
  ])('rejects %s', (_case, path) => {
    expect(isSafeReturnPath(path)).toBe(false);
  });
});

describe('loginSearchFor', () => {
  it('leaves the return path out for home with no query string', () => {
    expect(loginSearchFor('/')).toEqual({});
  });

  it('keeps a filtered view of home as the return path', () => {
    expect(loginSearchFor('/?status=interview')).toEqual({
      returnPath: '/?status=interview',
    });
  });

  it('keeps any other page as the return path', () => {
    expect(loginSearchFor('/logout')).toEqual({ returnPath: '/logout' });
  });
});
