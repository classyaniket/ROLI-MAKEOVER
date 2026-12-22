/**
 * Session cookie policy shared by the server client and the middleware.
 * All auth calls run server-side, so page scripts never need the tokens:
 * httpOnly keeps them out of reach of any injected script.
 */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const;
