import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Mail, X } from 'lucide-react'
import { SUPPORT_EMAIL } from '@/content/site'
import { primaryButtonClass } from '@/lib/styles'

const SUBJECT = 'Forgot password'

interface Props {
  open: boolean
  onClose: () => void
  username?: string
}

export function ForgotPasswordDialog({ open, onClose, username = '' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const who = username.trim()
  const message = who ? `I forgot my password.\n\nMy username is ${who}.` : 'I forgot my password.'
  const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(message).replace(/%0A/g, '%0D%0A')}`

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the address is visible on screen anyway */
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="forgot-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose() // click on the dark backdrop
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-line bg-card p-0 text-fg shadow-lift backdrop:bg-black/50"
    >
      {open && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="forgot-title" className="text-headline-md">
              Forgot your password?
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-surface-2"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <p className="mt-3 text-body-md text-muted">
            Please contact our support team by email and we will help you get back into your account.
          </p>

          <dl className="mt-5 space-y-3 rounded-lg border border-line bg-bg p-4 text-body-md">
            <div>
              <dt className="text-label-md uppercase text-subtle">Send to</dt>
              <dd className="mt-0.5 break-all">{SUPPORT_EMAIL}</dd>
            </div>
            <div>
              <dt className="text-label-md uppercase text-subtle">Subject</dt>
              <dd className="mt-0.5">{SUBJECT}</dd>
            </div>
            <div>
              <dt className="text-label-md uppercase text-subtle">Message</dt>
              <dd className="mt-0.5 whitespace-pre-line">{message}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <a href={href} className={`${primaryButtonClass} flex-1`}>
              <Mail aria-hidden className="size-4" />
              Email support
            </a>
            <button
              type="button"
              onClick={copyAddress}
              className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3.5 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
            >
              {copied ? <Check aria-hidden className="size-4 text-secondary" /> : <Copy aria-hidden className="size-4" />}
              {copied ? 'Copied' : 'Copy address'}
            </button>
          </div>
          <p role="status" className="sr-only">
            {copied ? 'Address copied' : ''}
          </p>
        </div>
      )}
    </dialog>
  )
}