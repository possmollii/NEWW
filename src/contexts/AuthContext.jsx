import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login as apiLogin, fetchUser, fetchRole } from '@/api/auth'
import { parseJwt } from '@/utils/helpers'
import { setAuthContext } from '@/api/core'

const AuthContext = createContext(null)

const STORAGE = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
  user: 'user',
  userRole: 'userRole',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState('')
  const [refreshToken, setRefreshToken] = useState('')
  const [userRole, setUserRole] = useState(null)
  const [loading, setLoading] = useState(true)

  const isAuth = !!accessToken
  const role = userRole?.name ?? 'guest'

  const shouldProactiveRefresh = () => {
    if (!accessToken) return false
    try {
      const payload = parseJwt(accessToken)
      if (!payload?.exp) return false
      const expMs = payload.exp * 1000
      return Date.now() > expMs - 30_000
    } catch {
      return false
    }
  }

  const persist = useCallback((tokens, userData, roleData) => {
    if (tokens?.accessToken) {
      localStorage.setItem(STORAGE.accessToken, tokens.accessToken)
    } else {
      localStorage.removeItem(STORAGE.accessToken)
    }
    if (tokens?.refreshToken) {
      localStorage.setItem(STORAGE.refreshToken, tokens.refreshToken)
    } else {
      localStorage.removeItem(STORAGE.refreshToken)
    }
    if (userData) {
      localStorage.setItem(STORAGE.user, JSON.stringify(userData))
    } else {
      localStorage.removeItem(STORAGE.user)
    }
    if (roleData) {
      localStorage.setItem(STORAGE.userRole, JSON.stringify(roleData))
    } else {
      localStorage.removeItem(STORAGE.userRole)
    }
  }, [])

  const setTokens = useCallback(
    ({ accessToken: access, refreshToken: refresh }) => {
      if (access) setAccessToken(access)
      if (refresh) setRefreshToken(refresh)
      persist({ accessToken: access, refreshToken: refresh }, user, userRole)
    },
    [persist, user, userRole]
  )

  const login = useCallback(
    async (email, password) => {
      const { access_token, refresh_token } = await apiLogin(email, password)
      setAccessToken(access_token)
      setRefreshToken(refresh_token)
      persist({ accessToken: access_token, refreshToken: refresh_token }, null, null)
      return { access_token, refresh_token }
    },
    [persist]
  )

  const fetchUserAndRole = useCallback(async (token = null) => {
    const tokenToUse = token || accessToken
    
    if (!tokenToUse) {
      console.error('[fetchUserAndRole] No access token')
      return
    }

    try {
      const payload = parseJwt(tokenToUse)
      if (!payload || !payload.user_id) {
        throw new Error('Invalid token payload')
      }

      const userData = await fetchUser(payload.user_id)
      setUser(userData)

      let roleData
      if (userData?.role_id) {
        roleData = await fetchRole(userData.role_id)
      } else {
        roleData = { name: payload?.role || 'guest' }
      }
      setUserRole(roleData)

      persist({ accessToken: tokenToUse, refreshToken }, userData, roleData)
    } catch (e) {
      console.error('[fetchUserAndRole] failed', e)
      const guestRole = { name: 'guest' }
      setUserRole(guestRole)
      persist({ accessToken: tokenToUse, refreshToken }, null, guestRole)
      throw e
    }
  }, [accessToken, refreshToken, persist])

  const logout = useCallback(() => {
    setAccessToken('')
    setRefreshToken('')
    setUser(null)
    setUserRole(null)
    persist(null, null, null)
  }, [persist])

  const init = useCallback(async () => {
    const storedAccessToken = localStorage.getItem(STORAGE.accessToken)
    const storedRefreshToken = localStorage.getItem(STORAGE.refreshToken)
    const storedUserRole = JSON.parse(localStorage.getItem(STORAGE.userRole) || 'null')
    const storedUser = JSON.parse(localStorage.getItem(STORAGE.user) || 'null')

    if (storedAccessToken) setAccessToken(storedAccessToken)
    if (storedRefreshToken) setRefreshToken(storedRefreshToken)
    if (storedUser) setUser(storedUser)
    if (storedUserRole) setUserRole(storedUserRole)

    setLoading(false)
  }, [])

  useEffect(() => {
    init()
  }, [init])

  // Set auth context ref for API interceptor
  useEffect(() => {
    setAuthContext({
      accessToken,
      refreshToken,
      setTokens,
      logout,
    })
  }, [accessToken, refreshToken, setTokens, logout])

  const value = {
    user,
    accessToken,
    refreshToken,
    userRole,
    isAuth,
    role,
    loading,
    login,
    logout,
    fetchUserAndRole,
    setTokens,
    shouldProactiveRefresh,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

