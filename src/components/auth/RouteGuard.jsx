import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDefaultRouteForUser, hasAnyRole, hasCapability } from '@/auth/permissions'
import AppLoader from '@/components/ui/AppLoader'

/**
 * Garde de route centralisé (UI / navigation uniquement).
 * Les autorisations réelles restent systématiquement vérifiées côté backend.
 */
export default function RouteGuard({
  capability,
  allowedRoles,
  redirectTo = '/login',
  unauthorizedRedirect,
  loadingMessage = 'Vérification de la session...',
  children
}) {
  const location = useLocation()
  const { user, loading, isAuthenticated, isSessionVerified } = useAuth()

  if (loading) {
    return <AppLoader message={loadingMessage} />
  }

  if (!isAuthenticated || !isSessionVerified || !user) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />
  }

  if (capability && !hasCapability(user, capability)) {
    const target = unauthorizedRedirect || getDefaultRouteForUser(user)
    return <Navigate to={target === location.pathname ? '/' : target} replace />
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasAnyRole(user, allowedRoles)) {
    const target = unauthorizedRedirect || getDefaultRouteForUser(user)
    return <Navigate to={target === location.pathname ? '/' : target} replace />
  }

  return children || <Outlet />
}
