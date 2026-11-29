import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/core/auth/AuthProvider'

function FullPageLoader() {
  return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>
}

/** Routes that need a signed-in user. Remembers where the user was going. */
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

/** Login/register pages: signed-in users go straight to the dashboard. */
export function GuestOnly() {
  const { session, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (session) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
