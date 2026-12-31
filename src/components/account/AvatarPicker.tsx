import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, X } from 'lucide-react'
import { profileUpdateFrom, updateProfile } from '@/api/auth'
import { FormAlert } from '@/components/auth/AuthShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/states'
import { useProfilePhotos } from '@/hooks/useProfilePhotos'
import { photoLabel } from '@/lib/profilePhotos'
import { primaryButtonClass } from '@/lib/styles'
import type { User } from '@/types/api'

interface Props {
  user: User
  open: boolean
  onClose: () => void
}

export function AvatarPicker({ user, open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="avatar-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose() // click on the dark backdrop
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-line bg-card p-0 text-fg shadow-lift backdrop:bg-black/50"
    >
      {/* Mounted only while open, so it starts fresh every time */}
      {open && <PickerBody user={user} onClose={onClose} />}
    </dialog>
  )
}

function PickerBody({ user, onClose }: { user: User; onClose: () => void }) {
  const queryClient = useQueryClient()
  const { query, photos, currentId } = useProfilePhotos(user)
  const [picked, setPicked] = useState<number | null>(null)
  const selected = picked ?? currentId

  const save = useMutation({
    mutationFn: (id: number) => updateProfile(profileUpdateFrom(user, id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      onClose()
    },
  })

  return (
    <div className="p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 id="avatar-title" className="text-headline-md">
          Choose your picture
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

      <div className="mt-5">
        {query.isPending && (
          <div aria-busy="true" className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} className="aspect-square rounded-full" />
            ))}
          </div>
        )}

        {query.isError && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}

        {!!query.data && photos.length === 0 && (
  <p className="text-body-md text-muted">
    No pictures are available right now.
  </p>
)}


        {photos.length > 0 && (
          <fieldset>
            <legend className="sr-only">Profile picture</legend>
            <div className="scrollbar-styled grid max-h-[50dvh] grid-cols-4 gap-3 overflow-y-auto p-1 sm:grid-cols-5">
              {photos.map((p) => (
                <label key={p.id} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name="profile-photo"
                    value={p.id}
                    checked={selected === p.id}
                    onChange={() => setPicked(p.id)}
                    className="peer sr-only"
                  />
                  <span className="block aspect-square overflow-hidden rounded-full border-2 border-transparent bg-surface-2 transition duration-160 ease-standard hover:scale-105 peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card">
                    {p.url ? (
                      <img src={p.url} alt={photoLabel(p.name)} loading="lazy" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-label-md">{p.id}</span>
                    )}
                  </span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-0.5 -bottom-0.5 hidden size-5 place-items-center rounded-full bg-violet-container text-white peer-checked:grid"
                  >
                    <Check className="size-3" />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div className="mt-4">
        <FormAlert message={save.isError ? save.error.message : null} />
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-line px-5 py-3 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={selected === null || selected === currentId || save.isPending}
          onClick={() => selected !== null && save.mutate(selected)}
          className={primaryButtonClass}
        >
          {save.isPending ? 'Saving…' : 'Save picture'}
        </button>
      </div>
    </div>
  )
}