import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'

interface FieldProps extends Omit<ComponentProps<'input'>, 'id' | 'className'> {
  label: string
  error?: string | null
  hint?: string
  trailing?: ReactNode
}

interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id' | 'className'> {
  label: string
  error?: string | null
  hint?: string
  children: ReactNode
}

export function Field({ label, error, hint, trailing, ...input }: FieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-label-lg">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...input}
          className={`h-12 w-full rounded-md border bg-bg px-4 text-body-md placeholder:text-subtle ${
            error ? 'border-deal' : 'border-line'
          } ${trailing ? 'pr-12' : ''}`}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-body-sm text-deal">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-body-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function PasswordField(props: Omit<FieldProps, 'type' | 'trailing'>) {
  const [visible, setVisible] = useState(false)

  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="grid size-10 place-items-center rounded-full text-subtle transition-colors duration-160 ease-standard hover:text-fg"
        >
          {visible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        </button>
      }
    />
  )
}

export function SelectField({ label, error, hint, children, ...select }: SelectFieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-label-lg">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...select}
          className={`h-12 w-full cursor-pointer appearance-none rounded-md border bg-bg pr-10 pl-4 text-body-md ${
            error ? 'border-deal' : 'border-line'
          }`}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-subtle" />
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-body-sm text-deal">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-body-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}