import type { ReactNode } from 'react'

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-display-md">{title}</h1>
        {subtitle && <p className="mt-2 text-body-lg text-muted">{subtitle}</p>}
        <div className="mt-8 rounded-xl border border-line bg-card p-6 shadow-card sm:p-8">{children}</div>
        {footer && <div className="mt-6 space-y-2 text-center text-body-md text-muted">{footer}</div>}
      </div>
    </div>
  )
}

export function FormAlert({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md border border-deal/40 bg-deal/10 px-4 py-3 text-body-md">
      {message}
    </p>
  )
}