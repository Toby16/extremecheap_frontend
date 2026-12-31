import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { isNotFound } from '@/api/client'
import { catalogQueries } from '@/api/queries'
import { BrandHeader, BrandHeaderSkeleton } from '@/components/catalog/BrandHeader'
import { BrandProducts } from '@/components/catalog/BrandProducts'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { ErrorState } from '@/components/ui/states'
import { CATEGORY_LABELS, type CategorySlug } from '@/lib/routes'
import type { BrandDetail } from '@/types/api'
import { Component as NotFoundPage } from './NotFoundPage'

export function Component() {
  const { brandSlug } = useParams()
  if (!brandSlug) return <NotFoundPage />
  return <BrandOverview brandSlug={brandSlug} />
}

function BrandOverview({ brandSlug }: { brandSlug: string }) {
  const [sp] = useSearchParams()
  const brand = useQuery(catalogQueries.brand(brandSlug))

  if (brand.isError && isNotFound(brand.error)) return <NotFoundPage />

  // The active tab comes from ?category=, and defaults to the brand's first category.
  const categories = brand.data?.categories ?? []
  const active: CategorySlug | undefined =
    categories.find((c) => c.slug === sp.get('category'))?.slug ?? categories[0]?.slug
  const noun = active ? CATEGORY_LABELS[active].toLowerCase() : 'products'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Brands', to: '/brands' },
          { label: brand.data?.name ?? '…' },
        ]}
      />

      {brand.isPending && <BrandHeaderSkeleton />}
      {brand.isError && (
        <div className="mt-8">
          <ErrorState message={brand.error.message} onRetry={() => brand.refetch()} />
        </div>
      )}

      {brand.data && (
        <>
          <BrandHeader brand={brand.data} count={null} />
          <BrandTabs brand={brand.data} active={active} />
          {active && (
            <BrandProducts
            brandName={brand.data.name}
              key={active}
              category={active}
              brand={brandSlug}
              title={`${brand.data.name} ${noun}`}
              description={`Everything ${brand.data.name} in ${noun}, with free delivery in 2 to 5 business days.`}
            />
          )}
        </>
      )}
    </div>
  )
}

function BrandTabs({ brand, active }: { brand: BrandDetail; active: CategorySlug | undefined }) {
  // A brand that sells in one category has nothing to switch between.
  if (brand.categories.length < 2) return null

  return (
    <nav aria-label={`${brand.name} categories`} className="mt-4">
      <ul className="inline-flex rounded-full border border-line bg-card p-1">
        {brand.categories.map((c) => (
          <li key={c.slug}>
            <Link
              to={{ search: `?category=${c.slug}` }}
              preventScrollReset
              aria-current={c.slug === active ? 'page' : undefined}
              className={[
                'block rounded-full px-4 py-2 text-label-lg transition duration-160 ease-standard',
                c.slug === active ? 'bg-violet-container text-white' : 'text-muted hover:text-fg',
              ].join(' ')}
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}