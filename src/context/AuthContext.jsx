import { useEffect, useState } from 'react'
import api, {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  clearStoredAuth,
} from '../api/axios'
import { AuthContext } from './auth'

const EMPTY_AUTH = { token: null, user: null }

function readStoredUser() {
  const rawUser = localStorage.getItem(USER_STORAGE_KEY)
  if (!rawUser) return null

  try {
    return JSON.parse(rawUser)
  } catch {
    clearStoredAuth()
    return null
  }
}

function getInitialAuth() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const user = readStoredUser()

  if (token && user) {
    return { token, user }
  }

  clearStoredAuth()
  return EMPTY_AUTH
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getInitialAuth)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredAuth()
      setAuth(EMPTY_AUTH)
    }

    window.addEventListener('lms:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('lms:unauthorized', handleUnauthorized)
  }, [])

  const saveAuth = (token, user) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    setAuth({ token, user })
  }

  const login = async (email, password) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })

      if (data?.token && data?.user) {
        saveAuth(data.token, data.user)
      }

      return data?.user
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password, role) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', {
        name,
        email,
        password,
        role,
      })

      if (data?.token && data?.user) {
        saveAuth(data.token, data.user)
      }

      return data
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    clearStoredAuth()
    setAuth(EMPTY_AUTH)
  }

  const value = {
    user: auth.user,
    token: auth.token,
    loading,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
