import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth'

function getFallbackPath(user) {
  return user?.role === 'student' ? '/my-courses' : '/instructor/dashboard'
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getFallbackPath(user)} replace />
  }

  return children
}
