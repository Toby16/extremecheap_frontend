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
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const getAuthToken = () => token;

export function setAuthToken(next: string) {
  token = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  emit();
}

export function clearAuthToken() {
  if (token === null) return;
  token = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  emit();
}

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
