import { useQuery } from '@tanstack/react-query'
import { catalogQueries } from '@/api/queries'
import { BASE_CURRENCY, useCurrency } from '@/lib/currency'

export function PriceNote() {
  const current = useCurrency()
  const { data } = useQuery(catalogQueries.currencies())
  if (current === BASE_CURRENCY) return null

  const name = data?.currencies.find((c) => c.code === current)?.name ?? current
  return (
    <p className="mt-3 text-body-sm text-muted">
      Prices shown in {name} are estimates from current exchange rates. The exact amount is fixed when you pay.
    </p>
  )
}