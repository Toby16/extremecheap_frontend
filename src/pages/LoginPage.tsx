import { useEffect, useState, type SubmitEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { AuthShell, FormAlert } from '@/components/auth/AuthShell';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';
import { Field, PasswordField } from '@/components/ui/Field';
import { useLogin } from '@/hooks/useAuth';
import { clearExpiredNotice, peekExpiredNotice, useAuthToken } from '@/lib/authToken'
import { safeNext } from '@/lib/safeNext';
import { primaryButtonClass } from '@/lib/styles';
import { SocialButtons } from '@/components/auth/SocialButtons';

export function Component() {
  const [sp] = useSearchParams();
  const token = useAuthToken();
  const login = useLogin();
  const next = safeNext(sp.get('next'));

  const [username, setUsername] = useState(sp.get('username') ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  const [forgotOpen, setForgotOpen] = useState(false);

    const [expired] = useState(peekExpiredNotice)
  useEffect(() => {
    clearExpiredNotice() 
  }, [])

          {expired && (
          <p role="status" className="rounded-md border border-line bg-surface-2 px-4 py-3 text-body-md">
            Your session has ended. Please log in again to continue.
          </p>
        )}
  // Logged in (or just logged in): go where the shopper was heading.
  if (token) return <Navigate to={next} replace />;

  function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!username.trim()) found.username = 'Enter your username.';
    if (!password) found.password = 'Enter your password.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      (
        e.currentTarget.elements.namedItem(first) as HTMLElement | null
      )?.focus();
      return;
    }
    login.mutate({ username, password });
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back."
      footer={
        <>
          <p>
            New here?{' '}
            <Link
              to="/signup"
              className="text-label-lg text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
          <p>
            Signed up but not activated yet?{' '}
            <Link
              to={`/activate${username.trim() ? `?username=${encodeURIComponent(username.trim())}` : ''}`}
              className="text-label-lg text-primary hover:underline"
            >
              Activate your account
            </Link>
          </p>
        </>
      }
    >
            <SocialButtons next={next} />
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="off"
          spellCheck={false}
          hint="The username we gave you when you signed up."
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={errors.username}
        />
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setForgotOpen(true)}
            className="text-label-lg text-primary hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <FormAlert message={login.isError ? login.error.message : null} />

        <button
          type="submit"
          disabled={login.isPending}
          className={`${primaryButtonClass} w-full`}
        >
          {login.isPending ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <ForgotPasswordDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        username={username}
      />
    </AuthShell>
  );
}
