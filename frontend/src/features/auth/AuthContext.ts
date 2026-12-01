import { createContext, useContext } from 'react'
import type { Session } from '../../lib/session.ts'
import type { User } from '../../lib/models.ts'

export interface AuthState {
  user: User | null; session: Session | null; loading: boolean; error: string; notice: string
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: (credential: string) => Promise<void>
  signOut: () => void; refresh: () => Promise<void>; setUser: (user: User) => void
}
export const AuthContext = createContext<AuthState | null>(null)
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is required')
  return value
}
