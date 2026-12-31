import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { deactivateAccount } from '@/api/auth'
import { FormAlert } from '@/components/auth/AuthShell'
import { useAuth } from '@/hooks/useAuth'

export function DeactivateAccount() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  const deactivate = useMutation({
    mutationFn: deactivateAccount,
    onSuccess: async () => {
      setOpen(false)
      await navigate('/', { replace: true }) // leave this protected page first, so we do not bounce to the login page
      logout()
    },
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  function cancel() {
    if (deactivate.isPending) return
    deactivate.reset()
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-deal/50 px-5 py-3 text-label-lg text-deal transition duration-160 ease-standard hover:bg-deal/10 active:scale-95"
      >
        Deactivate account
      </button>

      <dialog
        ref={ref}
        aria-labelledby="deactivate-title"
        onClose={() => setOpen(false)}
        onCancel={(e) => {
          if (deactivate.isPending) e.preventDefault()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) cancel() // click on the dark backdrop
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-line bg-card p-0 text-fg shadow-lift backdrop:bg-black/50"
      >
        {open && (
          <div className="p-6">
            <h2 id="deactivate-title" className="text-headline-md">
              Deactivate your account?
            </h2>
            <p className="mt-3 text-body-md text-muted">
              Your account will be deactivated and you will be logged out. If you change your mind later, contact our
              support team.
            </p>

            <div className="mt-4">
              <FormAlert message={deactivate.isError ? deactivate.error.message : null} />
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={cancel}
                disabled={deactivate.isPending}
                className="rounded-md border border-line px-5 py-3 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95 disabled:opacity-60"
              >
                Keep my account
              </button>
              <button
                type="button"
                onClick={() => deactivate.mutate()}
                disabled={deactivate.isPending}
                className="rounded-md bg-[#b01f44] px-5 py-3 text-label-lg text-white transition duration-160 ease-standard hover:bg-[#8f1736] active:scale-95 disabled:opacity-60"
              >
                {deactivate.isPending ? 'Deactivating…' : 'Yes, deactivate'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}