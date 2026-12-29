import { useSyncExternalStore } from 'react';
import type { Money } from '@/types/api';
import { getCurrencyInfo } from './currency';

// Units of each currency per 1 GBP. Filled in from the backend's /device/pricings (see the adapter).
let rates: Record<string, number> = { GBP: 1 };
let version = 0;
const listeners = new Set<() => void>();

export function setRates(next: Record<string, number>) {
  rates = { ...next, GBP: 1 };
  version += 1;
  listeners.forEach((listener) => listener());
}

export const hasRate = (code: string) => code in rates;

/** Converts between currencies. If a rate is missing, the price stays in its own currency. */
export function convertMoney(money: Money, target: string): Money {
  if (money.currency === target) return money;
  const from = rates[money.currency];
  const to = rates[target];
  if (!from || !to) return money;

  const major = money.amount / 10 ** getCurrencyInfo(money.currency).decimals;
  const converted = (major / from) * to;
  return {
    amount: Math.round(converted * 10 ** getCurrencyInfo(target).decimals),
    currency: target,
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Changes whenever new rates arrive, so components showing prices can update. */
export const useRatesVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0
  );
