import { useState, type SubmitEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { CheckCircle2 } from 'lucide-react'
import { requestActivation, verifyActivation } from '@/api/auth'
import { Field, PasswordField } from '@/components/ui/Field'
import { primaryButtonClass } from '@/lib/styles'
import { FormAlert } from './AuthShell'

/** The QR code could arrive as an image address or as base64, so accept both. Anything else is hidden. */
/** Turns whatever the backend sends as a QR code into something an <img> can show, or null if we cannot tell. */
function qrSource(value: unknown): string | null {
  if (typeof value !== 'string') return null
  // Python can send bytes as the text b'iVBOR...'. Strip that wrapper.
  const v = value.trim().replace(/^b(['"])/, '').replace(/['"]$/, '')
  if (!v) return null

  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i.test(v)) return v
  if (/^https:\/\//i.test(v)) return v

  // Raw SVG markup is shown through <img>, which never runs scripts.
  if (/^<svg[\s>]/i.test(v) || /^<\?xml/i.test(v)) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(v)}`
  }

  // Base64 with no prefix: the first characters tell us the image type.
  const b64 = v.replace(/\s/g, '')
  if (b64.length > 100 && /^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    const mime = b64.startsWith('iVBOR')
      ? 'image/png'
      : b64.startsWith('/9j/')
        ? 'image/jpeg'
        : b64.startsWith('R0lGOD')
          ? 'image/gif'
          : b64.startsWith('UklGR')
            ? 'image/webp'
            : b64.startsWith('PHN2Zy') || b64.startsWith('PD94bW')
              ? 'image/svg+xml'
              : 'image/png'
    return `data:${mime};base64,${b64}`
  }
  return null
}

interface Props {
  /** Passed right after signup, so the shopper does not have to type them again. */
  credentials?: { username: string; password: string }
  initialUsername?: string
}

export function ActivationPanel({ credentials, initialUsername = '' }: Props) {
  const [qrFailed, setQrFailed] = useState(false)
  const [username, setUsername] = useState(credentials?.username ?? initialUsername)
  const [password, setPassword] = useState(credentials?.password ?? '')
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({})

  const request = useMutation({ mutationFn: () => requestActivation(username.trim(), password) })
  const verify = useMutation({ mutationFn: verifyActivation })

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const found: typeof errors = {}
    if (!username.trim()) found.username = 'Enter your username.'
    if (!password) found.password = 'Enter your password.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      ;(e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
      return
    }
    request.mutate()
  }

  if (verify.isSuccess) {
    return (
      <div role="status" className="text-center">
        <CheckCircle2 aria-hidden className="mx-auto size-12 text-secondary" />
        <h2 className="mt-3 text-headline-md">Account activated</h2>
        <p className="mt-2 text-body-md text-muted">You can log in now.</p>
        <Link to={`/login?username=${encodeURIComponent(username.trim())}`} className={`${primaryButtonClass} mt-6 w-full`}>
          Log in
        </Link>
      </div>
    )
  }

  if (request.isSuccess) {
    const url = request.data.verification_url
    const qr = qrSource(request.data.qr_code)

    return (
      <div>
        <h2 className="text-headline-md">Activate your account</h2>
        {url ? (
          <>
            <p className="mt-2 text-body-md text-muted">Press the button to activate your account.</p>
            <div className="mt-5 space-y-4">
              <FormAlert message={verify.isError ? verify.error.message : null} />
              <button
                type="button"
                onClick={() => verify.mutate(url)}
                disabled={verify.isPending}
                className={`${primaryButtonClass} w-full`}
              >
                {verify.isPending ? 'Activating…' : 'Activate my account'}
              </button>
            </div>
            {qr && !qrFailed && (
              <div className="mt-6 border-t border-line pt-6 text-center">
                <p className="text-body-sm text-muted">Or scan this code with your phone:</p>
                <img
                  src={qr}
                  alt="QR code for activating your account"
                  className="mx-auto mt-3 size-44 rounded-lg bg-white p-2"
                  onError={() => setQrFailed(true)}
                />
              </div>
            )}
          </>
        ) : (
          <div className="mt-4">
            <FormAlert message="The server did not send an activation link. Please try again in a moment." />
          </div>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <h2 className="text-headline-md">Activate your account</h2>
      <p className="text-body-md text-muted">
        {credentials
          ? 'Activate your account to be able to log in.'
          : 'Enter your username and password and we will give you your activation link.'}
      </p>


      {!credentials && (
        <>
          <Field
            name="username"
            label="Username"
            autoComplete="username"
            autoCapitalize="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
          />
          <PasswordField
            name="password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
        </>
      )}

        <FormAlert message={request.isError ? request.error.message : null} />
      <button type="submit" disabled={request.isPending} className={`${primaryButtonClass} w-full`}>
        {request.isPending ? 'Please wait…' : 'Get my activation link'}
      </button>
    </form>
  )
}