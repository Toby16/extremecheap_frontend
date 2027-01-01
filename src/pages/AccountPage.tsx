import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { AvatarPicker } from '@/components/account/AvatarPicker'
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm'
import { DeactivateAccount } from '@/components/account/DeactivateAccount'
import { ProfileForm } from '@/components/account/ProfileForm'
import { Avatar } from '@/components/ui/Avatar'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/states'
import { useAuth } from '@/hooks/useAuth'
import { useProfilePhotos } from '@/hooks/useProfilePhotos'

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-xl border border-line bg-card p-6 shadow-card sm:p-8">
      <h2 id={id} className="text-headline-md">
        {title}
      </h2>
      {description && <p className="mt-2 text-body-md text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

export function Component() {
  const { user, profile, logout } = useAuth()
  const { currentId } = useProfilePhotos(user)
  const navigate = useNavigate()
  const [pickerOpen, setPickerOpen] = useState(false)

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')
  const rows = [
    { label: 'Name', value: fullName || null },
    { label: 'Email', value: user?.email ?? null },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My account' }]} />
      <h1 className="mt-6 text-display-md">My account</h1>

      <div className="mt-8 max-w-2xl space-y-6">
        {profile.isPending && (
          <div aria-busy="true" className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        )}

        {profile.isError && <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />}

        {user && (
          <>
            <Section id="details-heading" title="Your details">
              <div className="mb-5 flex flex-wrap items-center gap-4">
                <Avatar user={user} className="size-16" textClass="text-title-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-title-lg">{fullName || user.username}</p>
                  {user.username && <p className="truncate text-body-sm text-muted">@{user.username}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="rounded-md border border-line px-4 py-2.5 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
                >
                  Change picture
                </button>
              </div>
              <dl className="overflow-hidden rounded-lg border border-line">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-line px-5 py-4 text-body-md last:border-b-0"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="wrap-break-word">{row.value ?? '—'}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section
              id="contact-heading"
              title="Contact and address"
              description="We use these details to reach you about your orders."
            >
              <ProfileForm user={user} photoId={currentId} />
            </Section>

            <Section id="password-heading" title="Change password">
              <ChangePasswordForm />
            </Section>

            <Section
              id="danger-heading"
              title="Deactivate account"
              description="You will be logged out and will not be able to use this account until it is active again."
            >
              <DeactivateAccount />
            </Section>

            <AvatarPicker user={user} open={pickerOpen} onClose={() => setPickerOpen(false)} />
          </>
        )}

        <button
          type="button"
          onClick={async () => {
            await navigate('/') // leave this protected page first, so we do not bounce to the login page
            logout()
          }}
          className="rounded-md border border-line bg-card px-5 py-3 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
        >
          Log out
        </button>
      </div>
    </div>
  )
}