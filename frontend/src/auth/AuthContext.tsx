import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getToken, setToken } from '../api/client'
import type { AuthResponse } from '../api/types'
import { AuthContext } from './context'

const EMAIL_KEY = 'todo.email'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(() =>
    getToken() ? localStorage.getItem(EMAIL_KEY) : null,
  )

  const signIn = useCallback((auth: AuthResponse) => {
    setToken(auth.token)
    localStorage.setItem(EMAIL_KEY, auth.email)
    setEmail(auth.email)
  }, [])

  const signOut = useCallback(() => {
    setToken(null)
    localStorage.removeItem(EMAIL_KEY)
    setEmail(null)
  }, [])

  useEffect(() => {
    // Raised by the API client when the server rejects the stored token.
    window.addEventListener('auth:expired', signOut)
    return () => window.removeEventListener('auth:expired', signOut)
  }, [signOut])

  return (
    <AuthContext.Provider
      value={{ email, isAuthenticated: email !== null, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}
