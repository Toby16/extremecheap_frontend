import { safeNext } from './safeNext';

export type OAuthProvider = 'google' | 'twitter';

const NEXT_KEY = 'oauth-next';

/** Where the browser goes to start signing in. It points at the backend's own address (see VITE_AUTH_URL). */
export function oauthStartUrl(provider: OAuthProvider) {
  const origin =
    import.meta.env.VITE_AUTH_URL ?? import.meta.env.VITE_API_URL ?? '';
  const path = import.meta.env.VITE_API_PATH ?? '/api/v1';
  // Tells the backend where to send the shopper afterwards. It must only honour addresses on its own allow-list.
  const returnTo = `${window.location.origin}/auth/callback`;
  return `${origin}${path}/auth/${provider}?return_to=${encodeURIComponent(returnTo)}`;
}

/** Remembers where the shopper was heading, because the page is left completely during sign-in. */
export function rememberNext(next: string) {
  try {
    sessionStorage.setItem(NEXT_KEY, next);
  } catch {
    /* storage unavailable: the shopper lands on the home page */
  }
}

export function takeNext(): string {
  try {
    const value = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return safeNext(value);
  } catch {
    return '/';
  }
}

export interface CallbackResult {
  token: string | null;
  error: string | null; // a short code, never text from the address bar
}

/** Reads the result of the sign-in from the address: #token=... (preferred) or ?token=... */
export function parseCallback(
  loc: Pick<Location, 'hash' | 'search'>
): CallbackResult {
  const hash = new URLSearchParams(loc.hash.replace(/^#/, ''));
  const query = new URLSearchParams(loc.search);
  const read = (...names: string[]) => {
    for (const params of [hash, query]) {
      for (const name of names) {
        const value = params.get(name);
        if (value) return value;
      }
    }
    return null;
  };

  const token = read('token', 'access_token');
  if (token && /^[\w.~+/=-]{10,4096}$/.test(token))
    return { token, error: null };
  return {
    token: null,
    error: read('error') ?? (token ? 'invalid_token' : null),
  };
}
