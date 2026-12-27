import type { CurrencyInfo, CurrencyListResponse } from '@/types/api';

export const CURRENCIES: CurrencyInfo[] = [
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
];

// PLACEHOLDER rates: units of each currency per 1 USD.
const PER_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  NGN: 1550,
  BTC: 1 / 95_000,
  USDT: 1,
  USDC: 1,
  TRX: 4,
};

export function currencyList(): CurrencyListResponse {
  return {
    base: 'USD',
    updated_at: new Date(Date.now() - 4 * 60_000).toISOString(),
    currencies: CURRENCIES,
  };
}

/** The ?currency= value, or null if it is not one we support. No param means USD. */
export function requestedCurrency(request: Request): string | null {
  const code = new URL(request.url).searchParams.get('currency') ?? 'USD';
  return CURRENCIES.some((c) => c.code === code) ? code : null;
}

function convertCents(usdCents: number, code: string) {
  const info = CURRENCIES.find((c) => c.code === code);
  if (!info) return usdCents;
  return Math.round((usdCents / 100) * PER_USD[code] * 10 ** info.decimals);
}

function walk(value: unknown, code: string): unknown {
  if (Array.isArray(value)) return value.map((v) => walk(v, code));
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);
    // A Money object is exactly { amount, currency: 'USD' }
    if (
      keys.length === 2 &&
      typeof obj.amount === 'number' &&
      obj.currency === 'USD'
    ) {
      return { amount: convertCents(obj.amount, code), currency: code };
    }
    return Object.fromEntries(keys.map((k) => [k, walk(obj[k], code)]));
  }
  return value;
}

/** Converts every Money object in a response from USD to `code`. This is the work the real backend does. */
export function convertMoneyDeep<T>(data: T, code: string): T {
  return code === 'USD' ? data : (walk(data, code) as T);
}
