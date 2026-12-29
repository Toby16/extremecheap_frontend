import { useSyncExternalStore } from 'react';
import type { CurrencyInfo } from '@/types/api';

export const BASE_CURRENCY = 'GBP';
const STORAGE_KEY = 'currency';

// decimals: precision of Money.amount (minor units). display_decimals: how many to show.
export const KNOWN_CURRENCIES: CurrencyInfo[] = [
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
    symbol: 'BTC',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 6,
  },
  {
    code: 'ETH',
    name: 'Ethereum',
    symbol: 'ETH',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 4,
  },
  {
    code: 'USDT',
    name: 'Tether (USDT)',
    symbol: 'USDT',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'USDC',
    name: 'USD Coin (USDC)',
    symbol: 'USDC',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'TRX',
    name: 'TRON (TRX)',
    symbol: 'TRX',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'BNB',
    name: 'BNB (Binance Coin)',
    symbol: 'BNB',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 4,
  },
  {
    code: 'SOL',
    name: 'Solana',
    symbol: 'SOL',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 3,
  },
  {
    code: 'XRP',
    name: 'XRP (Ripple)',
    symbol: 'XRP',
    kind: 'crypto',
    decimals: 6,
    display_decimals: 2,
  },
  {
    code: 'DOGE',
    name: 'Dogecoin',
    symbol: 'DOGE',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 2,
  },
  {
    code: 'XMR',
    name: 'Monero',
    symbol: 'XMR',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 3,
  },
  {
    code: 'DASH',
    name: 'Dash',
    symbol: 'DASH',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 3,
  },
  {
    code: 'LTC',
    name: 'Litecoin',
    symbol: 'LTC',
    kind: 'crypto',
    decimals: 8,
    display_decimals: 3,
  },
];

/** The currencies shoppers can pick. A currency also needs a rate from the backend to show up. */
export const OFFERED_CURRENCIES = [
  'GBP',
  'USD',
  'EUR',
  'NGN',
  'BTC',
  'ETH',
  'USDT',
  'USDC',
  'TRX',
];

const registry = new Map<string, CurrencyInfo>(
  KNOWN_CURRENCIES.map((c) => [c.code, c])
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
