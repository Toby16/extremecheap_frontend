import { Link, useSearchParams } from 'react-router'
import { ActivationPanel } from '@/components/auth/ActivationPanel'
import { AuthShell } from '@/components/auth/AuthShell'

export function Component() {
  const [sp] = useSearchParams()

  return (
    <AuthShell
      title="Activate account"
      footer={
        <p>
          Already activated?{' '}
          <Link to="/login" className="text-label-lg text-primary hover:underline">
            Log in
          </Link>
        </p>
      }
    >
      <ActivationPanel initialUsername={sp.get('username') ?? ''} />
    </AuthShell>
  )
}