const key = 'focusspot.session.v1'
export interface Session { token: string; expiresAt: number }

export function readSession(): Session | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (value && typeof value.token === 'string' && typeof value.expiresAt === 'number' && Number.isFinite(value.expiresAt) && value.expiresAt > Date.now()) return value
    sessionStorage.removeItem(key)
  } catch { /* A blocked storage area must not prevent signing in. */ }
  return null
}

export function storeSession(value: Session | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value))
    else sessionStorage.removeItem(key)
  } catch { /* In-memory sessions still work when storage is unavailable. */ }
}
