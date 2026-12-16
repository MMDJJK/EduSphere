import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function PublicOnlyRoute() {
  const { loading, isAuthenticated, isAdmin } = useAuth()

  if (loading) return null

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />
  }

  return <Outlet />
}
