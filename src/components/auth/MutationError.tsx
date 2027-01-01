import { ApiError } from '@/api/client'
import { clearAuthToken } from '@/lib/authToken'
import { FormAlert } from './AuthShell'

/** Shows a failed save. If the session itself is the problem, it offers a way to log in again. */
export function MutationError({ error }: { error: unknown }) {
  if (!error) return null
  const message = error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.'

  if (error instanceof ApiError && error.code === 'SESSION_INVALID') {
    return (
      <FormAlert
        message={message}
        action={
          <button
            type="button"
            onClick={() => clearAuthToken({ expired: true })}
            className="shrink-0 rounded-md bg-violet-container px-4 py-2 text-label-lg text-white transition duration-160 ease-standard active:scale-95"
          >
            Log in again
          </button>
        }
      />
    )
  }
  return <FormAlert message={message} />
}