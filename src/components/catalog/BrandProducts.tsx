import { useInfiniteQuery } from '@tanstack/react-query'
import { catalogQueries } from '@/api/queries'
import { EmptyState, ErrorState } from '@/components/ui/states'
import { CATEGORY_LABELS, type CategorySlug } from '@/lib/routes'
import { ProductGrid, ProductGridSkeleton } from './ProductGrid'

interface Props {
  category: CategorySlug
  brand: string
  brandName: string
  title: string
  description?: string
}

export function BrandProducts({ category, brand, brandName, title, description }: Props) {
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery(
    catalogQueries.brandProducts(category, brand),
  )
  const items = data?.pages.flatMap((page) => page.items) ?? []
  const empty = data !== undefined && items.length === 0
  const noun = CATEGORY_LABELS[category].toLowerCase()

  return (
    <section aria-labelledby="brand-products-heading" className="mt-10">
      <h2 id="brand-products-heading" className="text-headline-lg">
        {title}
      </h2>
      {description && !empty && <p className="mt-2 text-body-lg text-muted">{description}</p>}

      <div className="mt-6" aria-busy={isPending}>
        {isPending && <ProductGridSkeleton count={8} />}
        {isError && !data && <ErrorState message={error.message} onRetry={() => refetch()} />}
        {empty && (
          <EmptyState
            title="No devices available"
            message={`We do not have any ${brandName} ${noun} right now. Please check back soon, or browse another brand.`}
            actionLabel={`Browse ${noun} brands`}
            actionTo={`/${category}`}
          />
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