import { http } from './http.ts';
import { CURRENT_USER } from './logIn.ts';

// Tokens a login in another tab shares, for the same User and for another.
export const SAME_USER_LOGIN_TOKEN = 'access-token-from-login-in-another-tab';
export const OTHER_USER_TOKEN = 'access-token-for-other-user';
export const OTHER_USER = {
  id: '0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2f',
  email: 'other-user@example.com',
};

// Knows only these two tokens. Put answersCurrentUser after it, for the one the
// tab itself logged in with.
export const answersEachUser = http.get(
  '/api/users/me',
  ({ request, response }) => {
    const authorization = request.headers.get('Authorization');
    if (authorization === `Bearer ${OTHER_USER_TOKEN}`) {
      return response(200).json(OTHER_USER);
    }
    if (authorization === `Bearer ${SAME_USER_LOGIN_TOKEN}`) {
      return response(200).json(CURRENT_USER);
    }
    return undefined;
  },
);
