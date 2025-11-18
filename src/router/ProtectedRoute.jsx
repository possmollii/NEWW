import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function ProtectedRoute({ children, roles = [], guestOnly = false }) {
  const { isAuth, role, loading } = useAuth()

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Загрузка...</div>
  }

  // If route is guest-only and user is authenticated, redirect to home
  if (guestOnly && isAuth && role !== 'guest') {
    const landing = { admin: '/admin', ecologist: '/eco-analysis', pr: '/users' }
    return <Navigate to={landing[role] || '/login'} replace />
  }

  // If route requires auth and user is not authenticated, redirect to login
  if (!guestOnly && !isAuth) {
    return <Navigate to="/login" replace />
  }

  // If user is authenticated but has guest role, redirect to login (no logout to avoid loops)
  if (!guestOnly && isAuth && role === 'guest') {
    console.warn('User has guest role, redirecting to login')
    return <Navigate to="/login" replace />
  }

  // If route has role restrictions and user doesn't have required role
  if (roles.length > 0 && !roles.includes(role)) {
    console.warn(`Access denied. Required roles: ${roles}, current role: ${role}`)
    const landing = { admin: '/admin', ecologist: '/eco-analysis', pr: '/users' }
    return <Navigate to={landing[role] || '/login'} replace />
  }

  return children
}

