import { useSyncExternalStore } from 'react';
import type { CurrencyInfo } from '@/types/api';

export const BASE_CURRENCY = 'GBP';
const STORAGE_KEY = 'currency';

const FALLBACK: CurrencyInfo[] = [
  {
    code: 'GBP',
    name: 'Pound sterling',
    symbol: '£',
    kind: 'fiat',
    decimals: 2,
    display_decimals: 2,
  },
  {
    code: 'USD',
    name: 'US dollar',
    symbol: '$',
    kind: 'fiat',
    decimals: 2,
    display_decimals: 2,
  },
  {
    code: 'USD',
    name: 'US dollar',
    symbol: '$',
    kind: 'fiat',
    decimals: 2,
    display_decimals: 2,
  },
  {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    kind: 'fiat',
    decimals: 2,
    display_decimals: 2,
  },
  {
    code: 'NGN',
    name: 'Nigerian naira',
    symbol: '₦',
    kind: 'fiat',
    decimals: 2,
    display_decimals: 0,
  },
  {
    code: 'BTC',
    name: 'Bitcoin',
    symbol: '₿',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 6,
  },
  {
    code: 'USDT',
    name: 'Tether',
    symbol: 'USDT',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'USDC',
    name: 'USD Coin',
    symbol: 'USDC',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'TRX',
    name: 'TRON',
    symbol: 'TRX',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
];

const registry = new Map<string, CurrencyInfo>(
  FALLBACK.map((c) => [c.code, c])
);

export function registerCurrencies(list: CurrencyInfo[]) {
  for (const c of list) registry.set(c.code, c);
}

export function getCurrencyInfo(code: string): CurrencyInfo {
  return (
    registry.get(code) ?? {
      code,
      name: code,
      symbol: code,
      kind: 'crypto',
      decimals: 2,
      display_decimals: 2,
    }
  );
}

// ---------- The currency the customer chose (remembered in the browser) ----------

function readStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value && /^[A-Z]{2,6}$/.test(value) ? value : BASE_CURRENCY;
  } catch {
    return BASE_CURRENCY;
  }
}

let active = readStored();
const listeners = new Set<() => void>();

export const getCurrency = () => active;

export function setCurrency(code: string) {
  if (code === active) return;
  active = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useCurrency = () =>
  useSyncExternalStore(subscribe, getCurrency, () => BASE_CURRENCY);
