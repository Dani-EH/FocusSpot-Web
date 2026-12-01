import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { api, errorMessage, privateApi, setAccessToken } from '../../lib/http.ts'
import { readSession, storeSession } from '../../lib/session.ts'
import type { Session } from '../../lib/session.ts'
import type { User } from '../../lib/models.ts'
import { AuthContext } from './AuthContext.ts'

interface LoginResponse { accessToken: string; expiresIn: number; user: User }

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => { const value = readSession(); setAccessToken(value?.token || null); return value })
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(session))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const generation = useRef(0)
  const signOut = useCallback(() => {
    generation.current++
    storeSession(null); setAccessToken(null); setSession(null); setUser(null); setLoading(false); setError('')
  }, [])
  const refresh = useCallback(async () => {
    const current = generation.current
    try {
      const { data } = await privateApi.get<User>('/users/me')
      if (current === generation.current) { setUser(data); setError(''); setLoading(false) }
    } catch (error) {
      if (current === generation.current) { setError(errorMessage(error)); setLoading(false) }
    }
  }, [])
  useEffect(() => {
    if (!session) return
    const restore = window.setTimeout(() => { void refresh() }, 0)
    const check = () => { void refresh() }
    const expired = () => { signOut(); setNotice('Your session has expired. Please sign in again.') }
    const timer = window.setTimeout(expired, Math.max(0, session.expiresAt - Date.now()))
    window.addEventListener('focusspot:session-expired', expired)
    window.addEventListener('focusspot:access-changed', check)
    window.addEventListener('focus', check)
    return () => { window.clearTimeout(restore); window.clearTimeout(timer); window.removeEventListener('focusspot:session-expired', expired); window.removeEventListener('focusspot:access-changed', check); window.removeEventListener('focus', check) }
  }, [session, refresh, signOut])
  function startSession(data: LoginResponse) {
    generation.current++
    const value = { token: data.accessToken, expiresAt: Date.now() + data.expiresIn * 1000 }
    storeSession(value); setAccessToken(value.token); setUser(data.user); setSession(value); setError(''); setNotice(''); setLoading(false)
  }

  async function signIn(email: string, password: string) {
    const { data } = await api.post<LoginResponse>('/auth/login', { email: email.trim(), password })
    startSession(data)
  }

  async function signInWithGoogle(credential: string) {
    const { data } = await api.post<LoginResponse>('/auth/google', { credential })
    startSession(data)
  }

  return <AuthContext.Provider value={{ user, session, loading, error, notice, signIn, signInWithGoogle, signOut, refresh, setUser }}>{children}</AuthContext.Provider>
}
