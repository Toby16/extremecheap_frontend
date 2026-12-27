import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { ChevronDown } from 'lucide-react'
import { catalogQueries } from '@/api/queries'
import { ProductGrid, ProductGridSkeleton } from '@/components/catalog/ProductGrid'
import { CategoryTiles } from '@/components/home/CategoryTiles'
import { SearchBox } from '@/components/search/SearchBox'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { EmptyState, ErrorState } from '@/components/ui/states'
import { CATEGORY_LABELS, CATEGORY_SLUGS, isCategorySlug, type CategorySlug } from '@/lib/routes'
import { parseScope, searchUrl, type SearchScope } from '@/lib/searchScope'
import type { ProductCard } from '@/types/api'

const PAGE = 24

const SORTS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
] as const

type SortValue = (typeof SORTS)[number]['value']

function sortItems(items: ProductCard[], sort: SortValue) {
  const list = [...items]
  if (sort === 'price_asc') return list.sort((a, b) => a.price.amount - b.price.amount)
  if (sort === 'price_desc') return list.sort((a, b) => b.price.amount - a.price.amount)
  if (sort === 'discount') return list.sort((a, b) => (b.discount?.percent ?? 0) - (a.discount?.percent ?? 0))
  return list // "best match" is the order the backend sent
}

export function Component() {
  const [sp] = useSearchParams()
  const q = (sp.get('q') ?? '').trim().slice(0, 100)
  const scope = parseScope(sp.get('scope'))
  const categoryParam = sp.get('category') ?? undefined
  // The category tab only applies to a search across everything.
  const category = scope === 'all' && isCategorySlug(categoryParam) ? categoryParam : undefined

  return q ? <Results q={q} scope={scope} category={category} /> : <SearchHome />
}

function SearchHome() {
  const { data } = useQuery(catalogQueries.suggest(''))

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
      <h1 className="mt-6 text-display-md">Search</h1>
      <div className="mt-6 max-w-2xl">
        <SearchBox variant="page" focusOnMount />
      </div>
      {data && data.trending.length > 0 && <TrendingChips terms={data.trending} />}
      <h2 className="mt-12 mb-6 text-headline-md">Or browse by category</h2>
      <CategoryTiles />
    </div>
  )
}

function Results({ q, scope, category }: { q: string; scope: SearchScope; category?: CategorySlug }) {
  const search = useQuery(catalogQueries.searchResults(q, scope))
  const data = search.data
  const total = data?.total ?? 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />

      <header className="mt-6 border-b border-line pb-6">
        <h1 className="text-display-md wrap-break-word">Results for “{q}”</h1>
        <p role="status" className="mt-2 min-h-7 text-body-lg text-muted">
          {data ? `${total} ${total === 1 ? 'product' : 'products'} found` : ''}
        </p>
        <div className="mt-5 max-w-2xl">
          <SearchBox key={`${q}|${scope}`} variant="page" initialQuery={q} />
        </div>
        {scope !== 'all' && (
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-md text-muted">
            <span>
              Searching in <strong className="text-fg">{CATEGORY_LABELS[scope]}</strong> only.
            </span>
            <Link to={searchUrl(q)} className="text-label-lg text-primary hover:underline">
              Search all categories
            </Link>
          </p>
        )}
      </header>

      {search.isPending && (
        <div className="mt-8">
          <ProductGridSkeleton count={8} />
        </div>
      )}
      {search.isError && (
        <div className="mt-8">
          <ErrorState message={search.error.message} onRetry={() => search.refetch()} />
        </div>
      )}

      {data && total === 0 && <NoResults q={q} scope={scope} />}

      {data && total > 0 && (
        <>
          {scope === 'all' && data.counts.length > 1 && (
            <CategoryTabs
              q={q}
              active={category}
              total={total}
              options={data.counts.map((c) => ({ value: c.slug, label: c.name, count: c.count }))}
            />
          )}
          {/* The key resets "show more" whenever the search, scope or tab changes */}
          <ResultList key={`${q}|${scope}|${category ?? 'all'}`} items={data.items} category={category} />
        </>
      )}
    </div>
  )
}

function ResultList({ items, category }: { items: ProductCard[]; category?: CategorySlug }) {
  const [sp, setSp] = useSearchParams()
  const [limit, setLimit] = useState(PAGE)

  const sortParam = sp.get('sort')
  const sort: SortValue = SORTS.some((s) => s.value === sortParam) ? (sortParam as SortValue) : 'relevance'

  const filtered = category ? items.filter((i) => i.category_slug === category) : items
  const sorted = sortItems(filtered, sort)
  const shown = sorted.slice(0, limit)

  function changeSort(value: string) {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === 'relevance') next.delete('sort')
        else next.set('sort', value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
    setLimit(PAGE)
  }

  return (
    <section aria-label="Search results" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3 shadow-card">
        <p className="text-body-md text-muted">
          Showing <strong className="text-fg tabular-nums">{shown.length}</strong> of{' '}
          <strong className="text-fg tabular-nums">{sorted.length}</strong> results
        </p>
        <label className="flex items-center gap-2 text-label-md text-muted">
          Sort:
          <span className="relative">
            <select
              value={sort}
              onChange={(e) => changeSort(e.target.value)}
              className="h-10 cursor-pointer appearance-none rounded-md border border-line bg-card pr-9 pl-3 text-label-lg text-fg"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
          </span>
        </label>
      </div>

      <div className="mt-4">
        {shown.length === 0 ? (
          <EmptyState title="Nothing in this category" message="Try another tab to see the rest of the results." />
        ) : (
          <ProductGrid products={shown} delivery />
        )}
      </div>

      {sorted.length > shown.length && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE)}
            className="rounded-md border border-line bg-card px-8 py-3 text-label-lg transition duration-160 ease-standard hover:-translate-y-0.5 hover:border-primary active:scale-95"
          >
            Show more ({sorted.length - shown.length} left)
          </button>
        </div>
      )}
    </section>
  )
}

function CategoryTabs({
  q,
  active,
  total,
  options,
}: {
  q: string
  active?: CategorySlug
  total: number
  options: { value: string; label: string; count: number }[]
}) {
  const base = `?q=${encodeURIComponent(q)}`
  const tabs = [
    { key: undefined, label: 'All', count: total, search: base },
    ...options.map((o) => ({ key: o.value, label: o.label, count: o.count, search: `${base}&category=${o.value}` })),
  ]

  return (
    <nav aria-label="Result categories" className="mt-6">
      <ul className="scrollbar-styled inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-card p-1">
        {tabs.map((tab) => {
          const on = tab.key === active
          return (
            <li key={tab.label} className="shrink-0">
              {/* A new search string, so the sort resets when you switch category */}
              <Link
                to={{ search: tab.search }}
                preventScrollReset
                aria-current={on ? 'page' : undefined}
                className={[
                  'block rounded-full px-4 py-2 text-label-lg whitespace-nowrap transition duration-160 ease-standard',
                  on ? 'bg-violet-container text-white' : 'text-muted hover:text-fg',
                ].join(' ')}
              >
                {tab.label} <span className="tabular-nums opacity-70">({tab.count})</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function TrendingChips({ terms }: { terms: string[] }) {
  return (
    <p className="mt-4 flex flex-wrap items-center gap-2 text-label-md text-muted">
      Trending:
      {terms.map((term) => (
        <Link
          key={term}
          to={`/search?q=${encodeURIComponent(term)}`}
          className="rounded-full border border-line bg-card px-3 py-1 text-fg transition duration-160 ease-standard hover:border-primary active:scale-95"
        >
          {term}
        </Link>
      ))}
    </p>
  )
}

function NoResults({ q, scope }: { q: string; scope: SearchScope }) {
  const { data } = useQuery(catalogQueries.suggest(''))

  return (
    <div className="mt-8">
      <EmptyState
        title={`No results for “${q}”`}
        message="Check the spelling, try fewer words, or search for a brand or model like “Samsung” or “MacBook”."
      />
      {scope !== 'all' && (
        <p className="mt-4 text-center">
          <Link to={searchUrl(q)} className="text-label-lg text-primary hover:underline">
            Search all categories for “{q}”
          </Link>
        </p>
      )}
      {data && data.trending.length > 0 && (
        <div className="mt-6 flex justify-center">
          <TrendingChips terms={data.trending} />
        </div>
      )}
      <p className="mt-6 flex flex-wrap justify-center gap-4 text-label-lg">
        {CATEGORY_SLUGS.map((slug) => (
          <Link key={slug} to={`/${slug}`} className="text-primary hover:underline">
            Browse {CATEGORY_LABELS[slug].toLowerCase()}
          </Link>
        ))}
      </p>
    </div>
  )
}