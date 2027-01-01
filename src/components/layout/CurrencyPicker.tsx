import { useEffect, useId, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { catalogQueries } from '@/api/queries'
import { Skeleton } from '@/components/ui/Skeleton'
import { useChangeCurrency } from '@/hooks/useChangeCurrency'
import { BASE_CURRENCY, useCurrency } from '@/lib/currency'
import type { CurrencyInfo } from '@/types/api'

export function CurrencyPicker() {
  const panelId = useId()
  const radioName = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  const current = useCurrency()
  const change = useChangeCurrency()
  const { data, isPending, isError } = useQuery(catalogQueries.currencies())

  // If the saved currency is no longer offered, go back to the base currency.
  useEffect(() => {
    if (data && !data.currencies.some((c) => c.code === current)) change(BASE_CURRENCY)
  }, [data, current, change])

  // Close when the user clicks or taps outside.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function choose(code: string) {
    change(code)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const fiat = data?.currencies.filter((c) => c.kind === 'fiat') ?? []
  const crypto = data?.currencies.filter((c) => c.kind === 'crypto') ?? []
  const updated = data
    ? new Date(data.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null
  const isMobile = window.matchMedia('(max-width: 639px)').matches
const buttonBottom = buttonRef.current?.getBoundingClientRect().bottom ?? 0


  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Currency: ${current}. Change currency`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 sm:px-3 text-label-lg transition duration-160 ease-standard hover:-translate-y-0.5 hover:border-primary active:scale-95"
      >
        <Globe aria-hidden className="hidden size-4 sm:block" />
        {current}
        <ChevronDown
          aria-hidden
          className={`size-3.5 text-subtle transition duration-160 ease-standard ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="fixed top-0 right-4 z-50 mt-2 w-[calc(100vw-2rem)] max-w-[20rem] rounded-xl border border-line bg-card p-3 shadow-lift sm:absolute sm:top-full sm:right-0 sm:mt-2"
  style={isMobile ? { top: buttonBottom + 8 } : undefined}
        >
          {isPending && (
            <div aria-busy="true" className="space-y-2 p-1">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          )}

          {isError && <p role="alert" className="p-3 text-body-sm text-muted">Could not load currencies. Prices stay in {current}.</p>}

          {data && (
            <>
              <Group title="Currencies" items={fiat} current={current} name={radioName} onChoose={choose} />
              <Group title="Crypto" items={crypto} current={current} name={radioName} onChoose={choose} />
              <p className="mt-3 border-t border-line px-1 pt-3 text-body-sm text-muted">
                Prices in other currencies are estimates from current exchange rates (updated {updated}). The exact
                amount is fixed when you pay.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Group({
  title,
  items,
  current,
  name,
  onChoose,
}: {
  title: string
  items: CurrencyInfo[]
  current: string
  name: string
  onChoose: (code: string) => void
}) {
  if (items.length === 0) return null

  return (
    <fieldset className="mt-1 first:mt-0">
      <legend className="px-3 pt-1 pb-1 text-label-md uppercase text-subtle">{title}</legend>
      {items.map((c) => (
        <label
          key={c.code}
          className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 transition-colors duration-160 ease-standard hover:bg-surface-2 has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-primary"
        >
          <input
            type="radio"
            name={name}
            value={c.code}
            checked={c.code === current}
            onChange={() => onChoose(c.code)}
            className="sr-only"
          />
                    <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-label-sm tracking-tight"
          >
            {c.kind === 'fiat' ? c.symbol : c.code}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-label-lg">{c.name}</span>
            <span className="block text-body-sm text-muted">{c.code}</span>
          </span>
          {c.code === current && <Check aria-hidden className="size-4 shrink-0 text-primary" />}
        </label>
      ))}
    </fieldset>
  )
}