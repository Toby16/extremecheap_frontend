
import { Link, NavLink } from 'react-router'
import { Heart, Moon, Package, Search, ShoppingBag, Sun } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { SearchBox } from '@/components/search/SearchBox'
import { useTheme } from '@/hooks/useTheme'
import { iconButtonClass } from '@/lib/styles'
import { CurrencyPicker } from './CurrencyPicker'
import { AccountMenu } from './AccountMenu'

const NAV = [
  { to: '/phones', label: 'Phones' },
  { to: '/laptops', label: 'Laptops' },
  { to: '/consoles', label: 'Gaming Consoles' },
  // { to: '/deals', label: 'Deals', accent: true },
]

function navClass(accent?: boolean) {
  return ({ isActive }: { isActive: boolean }) =>
    [
      'relative py-2 text-label-lg whitespace-nowrap transition-colors duration-160 ease-standard',
      accent ? 'text-deal' : isActive ? 'text-primary' : 'text-muted hover:text-fg',
      isActive ? 'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-current' : '',
    ].join(' ')
}

export function Header() {
  const { theme, toggle } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-3 sm:gap-6 px-4 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img src={theme === 'dark' ? '/logo-dark.png' : '/logo-light.png'} alt="logo" width={80} />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={navClass()}>
              {n.label}
            </NavLink>
          ))}
        </nav>

         <div className="ml-auto hidden max-w-md flex-1 md:block">
          <SearchBox variant="header" />
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <CurrencyPicker/>
          <Link to="/track-order" className="mr-1 hidden items-center gap-1.5 text-label-lg text-muted hover:text-fg xl:flex">
            <Package aria-hidden className="size-4" />
            Track Order
          </Link>
          <Link to="/search" aria-label="Search" className={`${iconButtonClass} md:hidden`}>
            <Search aria-hidden className="size-4" />
          </Link>
                    <span className="hidden sm:contents">
            <Link to="/wishlist" aria-label="Wishlist" className={iconButtonClass}>
              <Heart aria-hidden className="size-4" />
            </Link>
          </span>
          <Link to="/cart" aria-label="Cart" className={iconButtonClass}>
            <ShoppingBag aria-hidden className="size-4" />
          </Link>
          <AccountMenu/>
          <IconButton className='max-[359px]:hidden' label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
            {theme === 'dark' ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
          </IconButton>
        </div>
      </div>

      {/* Mobile and tablet: scrollable nav row (a full menu drawer comes later) */}
      <nav aria-label="Main mobile" className="flex gap-6 overflow-x-auto border-t border-line px-4 sm:px-8 lg:hidden">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={navClass()}>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </header>
  )
}