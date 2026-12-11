import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from '../api'
import { clearSession, readSession, saveSession } from '../api/session'

const AuthContext = createContext(null)

/** Holds the logged-in user and exposes login / register / logout to the whole app. */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession())

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password })
    saveSession(data)
    setSession({ token: data.access_token, user: data.user })
    return data.user
  }, [])

  // The API has no "register and sign in" endpoint, so sign in right after registering.
  const register = useCallback(
    async ({ name, email, password }) => {
      await api.register({ name, email, password })
      return login(email, password)
    },
    [login],
  )

  // Any 401 from a protected call (expired token) signs the user out.
  useEffect(() => {
    api.setUnauthorizedHandler(logout)
  }, [logout])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isAdmin: session?.user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
