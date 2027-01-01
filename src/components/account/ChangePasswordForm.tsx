import { useState, type SubmitEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { changePassword } from '@/api/auth'
import { PasswordField } from '@/components/ui/Field'
import { fieldErrorsFrom } from '@/lib/fieldErrors'
import { primaryButtonClass } from '@/lib/styles'
import { MutationError } from '../auth/MutationError'

interface Values {
  current: string
  next: string
  confirm: string
}

type Errors = Partial<Record<keyof Values, string>>

const EMPTY: Values = { current: '', next: '', confirm: '' }

export function ChangePasswordForm() {
  const [values, setValues] = useState<Values>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})

  const change = useMutation({
    mutationFn: () => changePassword({ old_password: values.current, new_password: values.next }),
    onSuccess: () => setValues(EMPTY),
  })

  const server = fieldErrorsFrom(change.error)
  const shown: Errors = {
    ...(server.old_password ? { current: server.old_password } : {}),
    ...(server.new_password ? { next: server.new_password } : {}),
    ...errors,
  }
  const hasFieldErrors = Object.keys(shown).length > 0

  const set = (key: keyof Values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    if (change.isSuccess || change.isError) change.reset()
  }

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const found: Errors = {}
    if (!values.current) found.current = 'Enter your current password.'
    if (values.next.length < 8) found.next = 'Use at least 8 characters.'
    else if (values.next === values.current) found.next = 'Choose a password you have not used just now.'
    if (values.confirm !== values.next) found.confirm = 'The two passwords do not match.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      ;(e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
      return
    }
    change.mutate()
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">

      <PasswordField
        name="current"
        label="Current password"
        autoComplete="current-password"
        value={values.current}
        onChange={set('current')}
        error={shown.current}
      />
      <PasswordField
        name="next"
        label="New password"
        autoComplete="new-password"
        hint="At least 8 characters."
        value={values.next}
        onChange={set('next')}
        error={shown.next}
      />
      <PasswordField
        name="confirm"
        label="Confirm new password"
        autoComplete="new-password"
        value={values.confirm}
        onChange={set('confirm')}
        error={shown.confirm}
      />

            {change.isError && !hasFieldErrors && <MutationError error={change.error} />}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={change.isPending} className={primaryButtonClass}>
          {change.isPending ? 'Changing…' : 'Change password'}
        </button>
        <p role="status" className="min-h-6 text-body-md">
          {change.isSuccess && (
            <span className="inline-flex items-center gap-1.5 text-secondary">
              <Check aria-hidden className="size-4" />
              Password changed
            </span>
          )}
        </p>
      </div>
    </form>
  )
}