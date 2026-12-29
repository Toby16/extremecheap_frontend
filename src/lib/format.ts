import type { Money } from '@/types/api';
import { getCurrency, getCurrencyInfo } from './currency';
import { convertMoney } from './rates';

const formatters = new Map<number, Intl.NumberFormat>();

function numberFormat(digits: number) {
  let formatter = formatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(digits, formatter);
  }
  return formatter;
}

export function formatMoney(money: Money, target: string = getCurrency()) {
  const { amount, currency } = convertMoney(money, target);
  const info = getCurrencyInfo(currency);
  const value = amount / 10 ** info.decimals;
  const places = info.display_decimals;
  const wholeFiat =
    info.kind === 'fiat' && Number(value.toFixed(places)) % 1 === 0;
  const number = numberFormat(wholeFiat ? 0 : places).format(value);
  return info.kind === 'fiat'
    ? `${info.symbol}${number}`
    : `${number} ${info.code}`;
}
