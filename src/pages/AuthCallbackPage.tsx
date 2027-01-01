import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { AuthShell, FormAlert } from '@/components/auth/AuthShell'
import { setAuthToken } from '@/lib/authToken'
import { parseCallback, takeNext } from '@/lib/oauth'
import { primaryButtonClass } from '@/lib/styles'

export function Component() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [result] = useState(() => parseCallback(window.location))
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return
    handled.current = true

    // Take the token out of the address bar and the history straight away.
    window.history.replaceState(window.history.state, '', window.location.pathname)
    if (!result.token) return

    queryClient.removeQueries({ queryKey: ['auth'] }) // drop anything cached for a previous user
    setAuthToken(result.token)
    navigate(takeNext(), { replace: true })
  }, [result, navigate, queryClient])

  if (result.token) {
    return (
      <AuthShell title="Signing you in…">
        <p role="status" className="text-body-md text-muted">
          One moment, please.
        </p>
      </AuthShell>
    )
  }

  // Only a short code from the address is used. The text shown is always our own.
  const message =
    result.error === 'access_denied'
      ? 'The sign-in was cancelled. You can try again whenever you like.'
      : 'We could not sign you in. Please try again, or log in with your username and password.'

  return (
    <AuthShell title="Sign-in failed">
      <div className="space-y-5">
        <FormAlert message={message} />
        <Link to="/login" className={`${primaryButtonClass} w-full`}>
          Back to log in
        </Link>
      </div>
    </AuthShell>
  )
}