import { useState } from 'react'
import { UserRound } from 'lucide-react'
import type { User } from '@/types/api'

export function userInitials(user: User | null) {
  const letters = [user?.firstName, user?.lastName].map((n) => n?.charAt(0)).filter(Boolean)
  if (letters.length > 0) return letters.join('').toUpperCase()
  return user?.username?.slice(0, 2).toUpperCase() ?? null
}

interface Props {
  user: User | null
  className?: string
  textClass?: string
}

/** The profile picture, or the shopper's initials if there is no picture or it fails to load. */
export function Avatar({ user, className = 'size-10', textClass = 'text-label-md' }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const url = user?.photoUrl ?? null

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        onError={() => setFailedUrl(url)}
                className={`${className} aspect-square shrink-0 rounded-full bg-surface-2 object-cover`}
      />
    )
  }

  const initials = userInitials(user)
  return (
    <span
      aria-hidden
            className={`grid ${className} aspect-square shrink-0 place-items-center rounded-full bg-violet-container ${textClass} text-white`}
    >
      {initials ?? <UserRound className="size-1/2" />}
    </span>
  )
}