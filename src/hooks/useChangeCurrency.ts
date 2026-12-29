import { useCallback } from 'react';
import { setCurrency } from '@/lib/currency';

export function useChangeCurrency() {
  return useCallback((code: string) => setCurrency(code), []);
}
