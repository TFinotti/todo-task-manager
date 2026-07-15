import { createContext } from 'react'
import type { AuthResponse } from '../api/types'

export interface AuthState {
  email: string | null
  isAuthenticated: boolean
  signIn: (auth: AuthResponse) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthState | null>(null)
