import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/states'
import { useAuth } from '@/hooks/useAuth'

export function Component() {
  const { user, profile, logout } = useAuth()

  const rows = [
    { label: 'Name', value: [user?.firstName, user?.lastName].filter(Boolean).join(' ') || null },
    { label: 'Username', value: user?.username ?? null },
    { label: 'Email', value: user?.email ?? null },
    { label: 'Phone', value: user?.phone ?? null },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My account' }]} />
      <h1 className="mt-6 text-display-md">My account</h1>

      <section aria-labelledby="profile-heading" className="mt-8 max-w-2xl">
        <h2 id="profile-heading" className="text-headline-md">
          Your details
        </h2>

        <div className="mt-4">
          {profile.isPending && (
            <div aria-busy="true" className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          )}

          {profile.isError && <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />}

          {user && (
            <dl className="overflow-hidden rounded-xl border border-line bg-card">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-line px-5 py-4 text-body-md last:border-b-0"
                >
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="break-words">{row.value ?? '—'}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <p className="mt-6 text-body-md text-muted">Orders, addresses and saved items will appear here soon.</p>

        <button
          type="button"
          onClick={logout}
          className="mt-6 rounded-md border border-line bg-card px-5 py-3 text-label-lg transition duration-160 ease-standard hover:border-primary active:scale-95"
        >
          Log out
        </button>
      </section>
    </div>
  )
}