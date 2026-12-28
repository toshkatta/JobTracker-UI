const BEARER_PREFIX = 'Bearer ';

export function createBearerHeader({ accessToken }: { accessToken: string }) {
  return { Authorization: `${BEARER_PREFIX}${accessToken}` };
}

// Only the check of a login in another tab brings its own token.
export function getBearerToken(request: Request) {
  return request.headers.get('Authorization')?.slice(BEARER_PREFIX.length);
}
