import { useInfiniteQuery } from '@tanstack/react-query'
import { catalogQueries } from '@/api/queries'
import { EmptyState, ErrorState } from '@/components/ui/states'
import type { CategorySlug } from '@/lib/routes'
import { ProductGrid, ProductGridSkeleton } from './ProductGrid'

interface Props {
  category: CategorySlug
  brand: string
  title: string
  description?: string
}

export function BrandProducts({ category, brand, title, description }: Props) {
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery(
    catalogQueries.brandProducts(category, brand),
  )
  const items = data?.pages.flatMap((page) => page.items) ?? []

  return (
    <section aria-labelledby="brand-products-heading" className="mt-10">
      <h2 id="brand-products-heading" className="text-headline-lg">
        {title}
      </h2>
      {description && <p className="mt-2 text-body-lg text-muted">{description}</p>}

      <div className="mt-6" aria-busy={isPending}>
        {isPending && <ProductGridSkeleton count={8} />}
        {isError && !data && <ErrorState message={error.message} onRetry={() => refetch()} />}
        {data && items.length === 0 && (
          <EmptyState title="Nothing here yet" message="We are adding more devices soon. Check back shortly." />
        )}
        {items.length > 0 && <ProductGrid products={items} delivery />}
      </div>

      {hasNextPage && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="rounded-md border border-line bg-card px-8 py-3 text-label-lg transition duration-160 ease-standard hover:-translate-y-0.5 hover:border-primary active:scale-95 disabled:opacity-60"
          >
            {isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </section>
  )
}