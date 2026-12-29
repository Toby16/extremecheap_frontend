import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react'
import type { ProductImage } from '@/types/api'

interface Props {
  images: ProductImage[]
  index: number
  onSelect: (index: number) => void
}

const arrow =
  'grid size-8 shrink-0 place-items-center rounded-full border border-line bg-card transition duration-160 ease-standard ' +
  'hover:border-primary active:scale-90 disabled:pointer-events-none disabled:opacity-30'

export function ThumbnailStrip({ images, index, onSelect }: Props) {
  const listRef = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ prev: false, next: false })
  // `images` is a new array on every parent render, so effects depend on the ids instead.
  const imageKey = images.map((img) => img.id).join()

  // Works out whether there are thumbnails hidden before or after the visible ones.
  const measure = useCallback(() => {
    const list = listRef.current
    if (!list) return
    // Vertical on large screens, horizontal on small ones.
    const vertical = getComputedStyle(list).flexDirection === 'column'
    const position = vertical ? list.scrollTop : list.scrollLeft
    const visible = vertical ? list.clientHeight : list.clientWidth
    const total = vertical ? list.scrollHeight : list.scrollWidth
    setEdges({ prev: position > 1, next: position + visible < total - 1 })
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    return () => observer.disconnect()
  }, [imageKey, measure])

  const overflowing = edges.prev || edges.next

  // Keep the selected thumbnail in view (for example after using the main image arrows).
  // This scrolls only the list, never the page.
  useEffect(() => {
    const list = listRef.current
    const item = list?.children[index] as HTMLElement | undefined
    if (!list || !item) return

    const reveal = (start: number, size: number, position: number, visible: number) => {
      if (start < position) return start - 2
      if (start + size > position + visible) return start + size - visible + 2
      return position
    }

    list.scrollTo({
      top: reveal(item.offsetTop, item.offsetHeight, list.scrollTop, list.clientHeight),
      left: reveal(item.offsetLeft, item.offsetWidth, list.scrollLeft, list.clientWidth),
      behavior: 'smooth',
    })
  }, [index, imageKey, overflowing])

  function scroll(direction: 1 | -1) {
    const list = listRef.current
    if (!list) return
    list.scrollBy({
      top: direction * list.clientHeight * 0.8,
      left: direction * list.clientWidth * 0.8,
      behavior: 'smooth',
    })
  }

  return (
    <div className="order-2 flex min-w-0 items-center gap-2 lg:order-1 lg:flex-col lg:self-start">
      {overflowing && (
        <button type="button" onClick={() => scroll(-1)} disabled={!edges.prev} aria-label="Scroll thumbnails back" className={arrow}>
          <ChevronLeft aria-hidden className="size-4 lg:hidden" />
          <ChevronUp aria-hidden className="hidden size-4 lg:block" />
        </button>
      )}

      {/* lg max height = five 80px thumbnails + four 12px gaps + 4px padding */}
      <ul
        ref={listRef}
        onScroll={measure}
        aria-label="Product images"
        className="relative flex min-w-0 gap-3 overflow-x-auto p-0.5 [scrollbar-width:none] lg:max-h-[28.25rem] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <li key={img.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-current={i === index}
              className={`block size-16 overflow-hidden rounded-lg border bg-surface-2 transition duration-160 ease-standard sm:size-20 ${
                i === index ? 'border-primary ring-1 ring-primary' : 'border-line opacity-70 hover:opacity-100'
              }`}
            >
              <img src={img.url} alt="" loading="lazy" className="size-full object-contain p-1.5" />
            </button>
          </li>
        ))}
      </ul>

      {overflowing && (
        <button type="button" onClick={() => scroll(1)} disabled={!edges.next} aria-label="Scroll thumbnails forward" className={arrow}>
          <ChevronRight aria-hidden className="size-4 lg:hidden" />
          <ChevronDown aria-hidden className="hidden size-4 lg:block" />
        </button>
      )}
    </div>
  )
}