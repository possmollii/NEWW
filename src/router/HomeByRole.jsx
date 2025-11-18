import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export default function HomeByRole() {
  const { role, isAuth } = useAuth()

  if (!isAuth) {
    return <Navigate to="/login" replace />
  }

  const landing = {
    admin: '/admin',
    ecologist: '/eco-analysis',
    pr: '/users',
  }

  const targetPath = landing[role]
  
  if (!targetPath) {
    console.warn(`No landing page for role: ${role}`)
    return <Navigate to="/login" replace />
  }

  return <Navigate to={targetPath} replace />
}

