import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getCurrency, setCurrency } from '@/lib/currency';

export function useChangeCurrency() {
  const queryClient = useQueryClient();

  return useCallback(
    (code: string) => {
      if (code === getCurrency()) return;
      setCurrency(code);
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'products' || query.queryKey[0] === 'home',
      });
    },
    [queryClient]
  );
}
