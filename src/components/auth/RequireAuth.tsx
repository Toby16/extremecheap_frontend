import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthToken } from '@/lib/authToken'

export function RequireAuth() {
  const token = useAuthToken()
  const location = useLocation()

  if (!token) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return <Outlet />
}