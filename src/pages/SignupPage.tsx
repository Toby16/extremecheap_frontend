import { useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { Check, Copy } from 'lucide-react'
import { signup } from '@/api/auth'
import { ActivationPanel } from '@/components/auth/ActivationPanel'
import { AuthShell, FormAlert } from '@/components/auth/AuthShell'
import { Field, PasswordField } from '@/components/ui/Field'
import { useAuthToken } from '@/lib/authToken'
import { primaryButtonClass } from '@/lib/styles'
import { SocialButtons } from '@/components/auth/SocialButtons'

interface Values {
  first_name: string
  last_name: string
  email: string
  country_code: string
  phone_number: string
  password: string
}

type Errors = Partial<Record<keyof Values, string>>

const digitsOnly = (value: string) => value.replace(/\D/g, '')

function validate(v: Values): Errors {
  const e: Errors = {}
  if (!v.first_name.trim()) e.first_name = 'Enter your first name.'
  if (!v.last_name.trim()) e.last_name = 'Enter your last name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter a valid email address.'
  if (!/^\d{1,4}$/.test(digitsOnly(v.country_code))) e.country_code = 'Enter your country code, for example 44.'
  if (!/^\d{6,15}$/.test(digitsOnly(v.phone_number))) e.phone_number = 'Enter a phone number using digits only.'
  if (v.password.length < 8) e.password = 'Use at least 8 characters.'
  return e
}

export function Component() {
  const token = useAuthToken()
  const create = useMutation({ mutationFn: signup })

  const [values, setValues] = useState<Values>({
    first_name: '',
    last_name: '',
    email: '',
    country_code: '',
    phone_number: '',
    password: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [copied, setCopied] = useState(false)

  if (token) return <Navigate to="/" replace />

  const set = (key: keyof Values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }))

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      ;(e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
      return
    }
    create.mutate({
      email: values.email.trim(),
      password: values.password,
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      country_code: digitsOnly(values.country_code),
      phone_number: digitsOnly(values.phone_number),
    })
  }

  // ---------- Step 2: account created ----------
  if (create.isSuccess) {
    const username = create.data.username ?? ''

    return (
      <AuthShell title="Account created" subtitle="One more step and you are in.">
        {username && (
          <div className="mb-6 rounded-lg border border-primary bg-primary/5 p-4">
            <p className="text-label-md uppercase text-primary">Your username</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="font-display text-headline-md break-all">{username}</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(username)
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 2000)
                  } catch {
                    /* clipboard blocked: the username is on screen */
                  }
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-line bg-card px-3 py-2 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
              >
                {copied ? <Check aria-hidden className="size-4 text-secondary" /> : <Copy aria-hidden className="size-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-2 text-body-sm text-muted">Save it. You will need it, with your password, to log in.</p>
          </div>
        )}
        <ActivationPanel credentials={username ? { username, password: values.password } : undefined} />
      </AuthShell>
    )
  }

  // ---------- Step 1: the form ----------
  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute."
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="text-label-lg text-primary hover:underline">
            Log in
          </Link>
        </p>
      }
    >
            <SocialButtons verb="Sign up with" />
      <form onSubmit={onSubmit} noValidate className="space-y-5">

        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="first_name" label="First name" autoComplete="given-name" value={values.first_name} onChange={set('first_name')} error={errors.first_name} />
          <Field name="last_name" label="Last name" autoComplete="family-name" value={values.last_name} onChange={set('last_name')} error={errors.last_name} />
        </div>

        <Field name="email" type="email" label="Email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />

        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
          <Field
            name="country_code"
            label="Country code"
            inputMode="numeric"
            autoComplete="tel-country-code"
            placeholder="44"
            value={values.country_code}
            onChange={set('country_code')}
            error={errors.country_code}
          />
          <Field
            name="phone_number"
            label="Phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            hint="Without the country code."
            value={values.phone_number}
            onChange={set('phone_number')}
            error={errors.phone_number}
          />
        </div>

        <PasswordField
          name="password"
          label="Password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />

      <FormAlert message={create.isError ? create.error.message : null} />
        <button type="submit" disabled={create.isPending} className={`${primaryButtonClass} w-full`}>
          {create.isPending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  )
}