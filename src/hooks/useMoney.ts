import { useCallback } from 'react';
import { useCurrency } from '@/lib/currency';
import { formatMoney } from '@/lib/format';
import { useRatesVersion } from '@/lib/rates';
import type { Money } from '@/types/api';

export function useMoney() {
  const currency = useCurrency();
  const version = useRatesVersion();
  return useCallback(
    (money: Money) => formatMoney(money, currency),
    [currency, version]
  );
}
