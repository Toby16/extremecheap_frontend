import { useRef, useState, type SubmitEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { updateProfile, type ProfileUpdate } from '@/api/auth'
import { MutationError } from '@/components/auth/MutationError'
import { Field, SelectField } from '@/components/ui/Field'
import { COUNTRIES } from '@/lib/countries'
import { fieldErrorsFrom } from '@/lib/fieldErrors'
import { primaryButtonClass } from '@/lib/styles'
import type { User } from '@/types/api'

interface Values {
  username: string
  countryCode: string
  phoneNumber: string
  country: string
  state: string
  city: string
  address: string
  postalCode: string
}

type Errors = Partial<Record<keyof Values, string>>

// The backend's field names, and ours.
const SERVER_FIELDS: Record<string, keyof Values> = {
  username: 'username',
  country_code: 'countryCode',
  phone_number: 'phoneNumber',
  country: 'country',
  state: 'state',
  city: 'city',
  address: 'address',
  postal_code: 'postalCode',
}

const digits = (value: string) => value.replace(/\D/g, '')

export function ProfileForm({ user, photoId }: { user: User; photoId: number | null }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<Values>({
    username: user.username ?? '',
    countryCode: user.countryCode ?? '',
    phoneNumber: user.phoneNumber ?? '',
    country: user.country ?? '',
    state: user.state ?? '',
    city: user.city ?? '',
    address: user.address ?? '',
    postalCode: user.postalCode ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState<string | null>(null)
  const savedUsername = useRef(user.username ?? '')

  const update = useMutation({
    mutationFn: (input: ProfileUpdate) => updateProfile(input),
    onSuccess: (_data, sent) => {
      const changed = sent.username !== savedUsername.current
      savedUsername.current = sent.username
      setNotice(changed ? `Saved. Your username is now ${sent.username}. Use it the next time you log in.` : 'Saved')
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
  })

  // Problems found by the backend, shown under the matching fields.
  const serverErrors: Errors = {}
  for (const [field, message] of Object.entries(fieldErrorsFrom(update.error))) {
    const key = SERVER_FIELDS[field]
    if (key) serverErrors[key] = message
  }
  // A plain message about the username (for example "already taken") belongs under that field.
  if (
    update.isError &&
    !serverErrors.username &&
    update.variables?.username !== savedUsername.current &&
    /user ?name|taken|exists|already/i.test(update.error.message)
  ) {
    serverErrors.username = update.error.message
  }
  const shown: Errors = { ...serverErrors, ...errors }
  const hasFieldErrors = Object.keys(shown).length > 0

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setNotice(null)
    if (update.isError) update.reset()
  }

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const found: Errors = {}
    // These username rules are a guess. The backend has the final say and its message will show here.
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(values.username.trim())) {
      found.username = 'Use 3 to 30 letters, numbers, dots, hyphens or underscores.'
    }
    if (!/^\d{1,4}$/.test(digits(values.countryCode))) found.countryCode = 'Enter your country code, for example 44.'
    if (!/^\d{6,15}$/.test(digits(values.phoneNumber))) found.phoneNumber = 'Enter a phone number using digits only.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      ;(e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
      return
    }
    update.mutate({
      username: values.username.trim(),
      ...(photoId !== null ? { profile_photo: photoId } : {}),
      country_code: digits(values.countryCode),
      phone_number: digits(values.phoneNumber),
      country: values.country,
      state: values.state.trim(),
      city: values.city.trim(),
      address: values.address.trim(),
      postal_code: values.postalCode.trim(),
    })
  }

  const knownCountry = COUNTRIES.some((c) => c.code === values.country)
  const usernameChanging = values.username.trim() !== savedUsername.current

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">

      <Field
        name="username"
        label="Username"
        autoComplete="username"
        autoCapitalize="off"
        spellCheck={false}
        hint={
          usernameChanging
            ? 'You will use this new username to log in from now on.'
            : 'You use this to log in. You can change it.'
        }
        value={values.username}
        onChange={set('username')}
        error={shown.username}
      />

      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
        <Field
          name="countryCode"
          label="Country code"
          inputMode="numeric"
          autoComplete="tel-country-code"
          placeholder="44"
          value={values.countryCode}
          onChange={set('countryCode')}
          error={shown.countryCode}
        />
        <Field
          name="phoneNumber"
          label="Phone number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          hint="Without the country code."
          value={values.phoneNumber}
          onChange={set('phoneNumber')}
          error={shown.phoneNumber}
        />
      </div>

      <SelectField
        name="country"
        label="Country"
        autoComplete="country"
        value={values.country}
        onChange={set('country')}
        error={shown.country}
      >
        <option value="">Select your country</option>
        {!knownCountry && values.country && <option value={values.country}>{values.country}</option>}
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </SelectField>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="state" label="State or region" autoComplete="address-level1" value={values.state} onChange={set('state')} error={shown.state} />
        <Field name="city" label="City" autoComplete="address-level2" value={values.city} onChange={set('city')} error={shown.city} />
      </div>

      <Field name="address" label="Address" autoComplete="street-address" value={values.address} onChange={set('address')} error={shown.address} />
      <Field name="postalCode" label="Postal code" autoComplete="postal-code" value={values.postalCode} onChange={set('postalCode')} error={shown.postalCode} />

              {update.isError && !hasFieldErrors && <MutationError error={update.error} />}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={update.isPending} className={primaryButtonClass}>
          {update.isPending ? 'Saving…' : 'Save changes'}
        </button>
        <p role="status" className="min-h-6 text-body-md">
          {notice && (
            <span className="inline-flex items-start gap-1.5 text-secondary">
              <Check aria-hidden className="mt-1 size-4 shrink-0" />
              {notice}
            </span>
          )}
        </p>
      </div>
    </form>
  )
}