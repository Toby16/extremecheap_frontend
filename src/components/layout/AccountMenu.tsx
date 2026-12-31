import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LogOut, User as UserIcon, UserRound } from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import type { User } from '@/types/api'

function initials(user: User | null) {
  const letters = [user?.firstName, user?.lastName].map((n) => n?.charAt(0)).filter(Boolean)
  if (letters.length > 0) return letters.join('').toUpperCase()
  return user?.username?.slice(0, 2).toUpperCase() ?? null
}

export function AccountMenu() {
  const { status, user, isLoadingUser, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  // Close when the user clicks or taps outside.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  if (status === 'guest') {
    const here = location.pathname + location.search
    const onAuthPage = ['/login', '/signup', '/activate'].includes(location.pathname)
    const to = onAuthPage || here === '/' ? '/login' : `/login?next=${encodeURIComponent(here)}`

    return (
      <Link
        to={to}
        aria-label="Log in"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-card px-3 text-label-lg transition duration-160 ease-standard hover:-translate-y-0.5 hover:border-primary active:scale-95"
      >
        <UserRound aria-hidden className="size-4" />
        <span className="hidden sm:inline">Log in</span>
      </Link>
    )
  }

  if (isLoadingUser) return <Skeleton className="size-10 rounded-full" />

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || 'My account'
  const letters = initials(user)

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
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="grid size-10 place-items-center rounded-full bg-violet-container text-label-md text-white transition duration-160 ease-standard hover:-translate-y-0.5 hover:shadow-lift active:scale-95"
      >
        {letters ?? <UserRound aria-hidden className="size-4" />}
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute top-full right-0 z-50 mt-2 w-64 rounded-xl border border-line bg-card p-2 shadow-lift"
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <p className="truncate text-title-md">{name}</p>
            {user?.username && <p className="truncate text-body-sm text-muted">@{user.username}</p>}
          </div>
          <Link
            to="/account"
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-label-lg transition-colors duration-160 ease-standard hover:bg-surface-2"
          >
            <UserIcon aria-hidden className="size-4" />
            My account
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              logout()
              navigate('/')
            }}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-label-lg transition-colors duration-160 ease-standard hover:bg-surface-2"
          >
            <LogOut aria-hidden className="size-4" />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}