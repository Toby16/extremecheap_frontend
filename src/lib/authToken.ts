import { useSyncExternalStore } from 'react';

const KEY = 'auth-token';

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let token = read();
let expiredNotice = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const getAuthToken = () => token;

export function setAuthToken(next: string) {
  token = next;
  expiredNotice = false;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* storage unavailable: the login lasts until the page is closed */
  }
  emit();
}

/** `expired: true` means the server rejected the token, so the login page can explain why the shopper is back there. */
export function clearAuthToken(options: { expired?: boolean } = {}) {
  if (token === null) return;
  token = null;
  if (options.expired) expiredNotice = true;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  emit();
}

export const peekExpiredNotice = () => expiredNotice;
export const clearExpiredNotice = () => {
  expiredNotice = false;
};

// Logging in or out in one tab updates the other tabs.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    token = read();
    emit();
  }
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useAuthToken = () =>
  useSyncExternalStore(subscribe, getAuthToken, () => null);
