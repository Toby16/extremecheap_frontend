import type { Brand } from '@/types/api'

type Size = 'md' | 'lg'

// Short names like HP and HTC show in full, longer names show their first letter.
function initials(name: string) {
  return name.length <= 3 ? name.toUpperCase() : name.charAt(0).toUpperCase()
}

export function BrandLogo({ brand, size = 'md' }: { brand: Brand; size?: Size }) {
  const box = size === 'lg' ? 'size-20' : 'size-16'

  if (brand.logo_url) {
  return (
   <span className={`grid ${box} shrink-0 place-items-center rounded-lg bg-white`}>
  <img
    src={brand.logo_url}
    alt={`${brand.name} logo`}
    loading="lazy"
    className="h-full w-full object-contain"
  />
</span>
  )
}

  return (
    <span
      aria-hidden
      className={`grid ${box} place-items-center rounded-lg bg-surface-2 font-display text-fg ${
        size === 'lg' ? 'text-headline-md' : 'text-title-lg'
      }`}
    >
      {initials(brand.name)}
    </span>
  )
}