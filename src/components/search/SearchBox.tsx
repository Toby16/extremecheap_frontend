import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { ChevronDown, Clock, Search, TrendingUp, X } from 'lucide-react'
import { catalogQueries } from '@/api/queries'
import { Skeleton } from '@/components/ui/Skeleton'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatMoney } from '@/lib/format'
import { addRecentSearch, clearRecentSearches, getRecentSearches } from '@/lib/recentSearches'
import { SCOPES, scopeForLocation, scopeLabel, searchUrl, type SearchScope } from '@/lib/searchScope'
import { Highlight } from './Highlight'
import { useMoney } from '@/hooks/useMoney'

type Variant = 'header' | 'hero' | 'page'

interface Option {
  id: string
  group: string
  label: string
  hint?: string
  price?: string
  image?: string
  icon?: 'recent' | 'trending'
  highlight?: boolean
  to: string
  save?: string // the search term to remember when this option is chosen
}

const BOX: Record<Variant, string> = {
  header: 'h-11 bg-card',
  hero: 'h-12 bg-bg',
  page: 'h-14 bg-bg text-body-lg',
}

const PANEL: Record<Variant, string> = {
  header: 'right-0 w-[min(30rem,calc(100vw-2rem))]',
  hero: 'inset-x-0',
  page: 'inset-x-0',
}

interface Props {
  variant: Variant
  initialQuery?: string
  focusOnMount?: boolean
}

export function SearchBox({ variant, initialQuery = '', focusOnMount = false }: Props) {
  const fmt = useMoney()
  const navigate = useNavigate()
  const location = useLocation()
  const uid = useId()
  const listId = `${uid}-list`
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [value, setValue] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState<string[]>([])

  // The scope follows the page. A choice made in the selector only counts for the page it was made on.
  const defaultScope = scopeForLocation(location.pathname, location.search)
  const [choice, setChoice] = useState<{ base: SearchScope; value: SearchScope } | null>(null)
  const scope = choice && choice.base === defaultScope ? choice.value : defaultScope

  const typed = value.trim()
  const debounced = useDebouncedValue(typed, 200)
  const term = debounced.length >= 2 ? debounced : '' // under 2 letters we show recent and trending instead

  const { data, isPending, isError, isPlaceholderData } = useQuery({
    ...catalogQueries.suggest(term, scope),
    enabled: open,
  })

  const options = useMemo<Option[]>(() => {
    const out: Option[] = []

    if (!term) {
      recent.forEach((r) =>
        out.push({ id: `recent-${r}`, group: 'Recent searches', label: r, icon: 'recent', to: searchUrl(r, scope), save: r }),
      )
      data?.trending.forEach((t) =>
        out.push({ id: `trend-${t}`, group: 'Trending', label: t, icon: 'trending', to: searchUrl(t, scope), save: t }),
      )
      return out
    }

    if (!data || data.query === '') return out // still showing the empty-query answer while loading

    data.products.forEach((p) =>
      out.push({
        id: `p-${p.id}`,
        group: 'Products',
        label: p.name,
        hint: p.brand.name,
        price: formatMoney(p.price),
        image: p.image.url,
        highlight: true,
        to: `/product/${p.slug}`,
      }),
    )
    data.brands.forEach((b) =>
      out.push({
        id: `b-${b.slug}`,
        group: 'Brands',
        label: b.name,
        hint: scope === 'all' ? 'Brand' : `${scopeLabel(scope)} brand`,
        highlight: true,
        to: scope === 'all' ? `/brands/${b.slug}` : `/${scope}/${b.slug}`,
      }),
    )
    data.categories.forEach((c) =>
      out.push({
        id: `c-${c.slug}`,
        group: 'Categories',
        label: c.name,
        hint: `${c.count} ${c.count === 1 ? 'result' : 'results'} for “${term}”`,
        to: `${searchUrl(term)}&category=${c.slug}`,
        save: term,
      }),
    )
    if (data.total > 0) {
      out.push({
        id: 'all',
        group: '',
        label: `See all ${data.total} results for “${term}”`,
        to: searchUrl(term, scope),
        save: term,
      })
    }
    return out
  }, [term, data, recent, scope, fmt])

  const activeIndex = active < options.length ? active : -1

  useEffect(() => {
    if (focusOnMount) inputRef.current?.focus()
  }, [focusOnMount])

  useEffect(() => {
    if (activeIndex >= 0) document.getElementById(`${uid}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, uid])

  // Close when the user clicks or taps outside.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function close() {
    setOpen(false)
    setActive(-1)
  }

  function choose(option: Option) {
    if (option.save) addRecentSearch(option.save)
    close()
    inputRef.current?.blur()
    navigate(option.to)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (activeIndex >= 0) return choose(options[activeIndex])
    if (!typed) return
    addRecentSearch(typed)
    close()
    inputRef.current?.blur()
    navigate(searchUrl(typed, scope))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      if (options.length === 0) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i === -1 ? (step === 1 ? 0 : options.length - 1) : (i + step + options.length) % options.length))
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      close()
    }
  }

  const showSkeleton = open && term !== '' && isPending
  const noMatches = open && term !== '' && data && data.query !== '' && data.total === 0
  const showPanel = open && (options.length > 0 || showSkeleton || noMatches || (term !== '' && isError))

  const placeholder =
    scope === 'all'
      ? variant === 'header'
        ? 'Search Samsung, Apple, PS5...'
        : 'Search Samsung, iPhone, PS5, MacBook...'
      : `Search ${scopeLabel(scope).toLowerCase()}...`

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close()
      }}
    >
      <form role="search" onSubmit={submit} className="flex gap-2">
        <div
          className={`flex flex-1 items-stretch rounded-md border border-line focus-within:ring-2 focus-within:ring-primary ${BOX[variant]}`}
        >
          <div className="relative shrink-0 border-r border-line">
            <label htmlFor={`${uid}-scope`} className="sr-only">
              Search in
            </label>
            <select
              id={`${uid}-scope`}
              value={scope}
              onChange={(e) => {
                setChoice({ base: defaultScope, value: e.target.value as SearchScope })
                setActive(-1)
                setOpen(true)
              }}
              className="h-full w-23 cursor-pointer appearance-none rounded-l-md bg-transparent pr-6 pl-3 text-label-lg focus-visible:outline-none"
            >
              {SCOPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-subtle" />
          </div>

          <div className="relative min-w-0 flex-1">
            <label htmlFor={`${uid}-input`} className="sr-only">
              Search products
            </label>
            <input
              ref={inputRef}
              id={`${uid}-input`}
              type="text"
              role="combobox"
              aria-expanded={open && options.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeIndex >= 0 ? `${uid}-opt-${activeIndex}` : undefined}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="search"
              maxLength={100}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                setActive(-1)
                setOpen(true)
              }}
              onFocus={() => {
                setRecent(getRecentSearches())
                setOpen(true)
              }}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className="size-full rounded-r-md bg-transparent pr-10 pl-10 text-body-md placeholder:text-subtle focus-visible:outline-none"
            />
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
            {value && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setValue('')
                  setActive(-1)
                  inputRef.current?.focus()
                }}
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-subtle transition duration-160 ease-standard hover:bg-surface-2 hover:text-fg"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        </div>

        {variant !== 'header' && (
          <button
            type="submit"
            className="rounded-md bg-violet-container px-5 text-label-lg text-white transition duration-160 ease-standard hover:-translate-y-0.5 hover:shadow-lift active:scale-95"
          >
            Search
          </button>
        )}
      </form>

      <p role="status" className="sr-only">
        {open && term && data && data.query !== '' ? `${data.total} results` : ''}
      </p>

      {showPanel && (
        <div
          className={`scrollbar-styled absolute top-full z-50 mt-2 max-h-[min(28rem,70dvh)] overflow-y-auto rounded-xl border border-line bg-card p-2 shadow-lift ${PANEL[variant]}`}
        >
          {showSkeleton && (
            <div aria-busy="true" className="space-y-2 p-1">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          )}

          {term !== '' && isError && (
            <p role="alert" className="p-3 text-body-sm text-muted">
              Suggestions are unavailable right now. Press Enter to search.
            </p>
          )}

          {noMatches && (
            <p className="p-3 text-body-md text-muted">
              No matches for “{term}”{scope === 'all' ? '' : ` in ${scopeLabel(scope).toLowerCase()}`}. Press Enter to search anyway.
            </p>
          )}

          {options.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Search suggestions"
              className={isPlaceholderData ? 'opacity-60 transition-opacity duration-160 ease-standard' : ''}
            >
              {options.map((o, i) => (
                <li key={o.id} role="presentation">
                  {o.group && o.group !== options[i - 1]?.group && (
                    <p className="px-3 pt-2 pb-1 text-label-md uppercase text-subtle">{o.group}</p>
                  )}
                  <div
                    id={`${uid}-opt-${i}`}
                    role="option"
                    aria-selected={i === activeIndex}
                    onMouseDown={(e) => e.preventDefault()} // keep the focus in the input
                    onClick={() => choose(o)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 ${
                      i === activeIndex ? 'bg-primary/10' : ''
                    } ${o.id === 'all' ? 'text-primary' : ''}`}
                  >
                    {o.image ? (
                      <img src={o.image} alt="" className="size-10 shrink-0 rounded-md bg-surface-2 object-contain p-1" />
                    ) : o.icon === 'recent' ? (
                      <Clock aria-hidden className="size-4 shrink-0 text-subtle" />
                    ) : o.icon === 'trending' ? (
                      <TrendingUp aria-hidden className="size-4 shrink-0 text-subtle" />
                    ) : o.id !== 'all' ? (
                      <Search aria-hidden className="size-4 shrink-0 text-subtle" />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label-lg">
                        {o.highlight ? <Highlight text={o.label} query={typed} /> : o.label}
                      </span>
                      {o.hint && <span className="block truncate text-body-sm text-muted">{o.hint}</span>}
                    </span>
                    {o.price && <span className="shrink-0 text-label-lg tabular-nums">{o.price}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {term === '' && recent.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecentSearches()
                setRecent([])
              }}
              className="mt-1 w-full rounded-md px-3 py-2 text-left text-label-md text-muted transition-colors duration-160 ease-standard hover:text-fg"
            >
              Clear recent searches
            </button>
          )}
        </div>
      )}
    </div>
  )
}