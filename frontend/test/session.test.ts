import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { readSession, storeSession } from '../src/lib/session.ts'

function storage(initial?: string) {
  const values = new Map<string, string>(initial ? [['focusspot.session.v1', initial]] : [])
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (key: string) => values.get(key) || null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) } })
  return values
}
afterEach(() => { Reflect.deleteProperty(globalThis, 'sessionStorage') })

test('expired or malformed sessions are never restored', () => {
  for (const value of ['broken JSON', 'null', '{}', JSON.stringify({ token: 'old', expiresAt: Date.now() - 1 }), JSON.stringify({ token: 12, expiresAt: Date.now() + 60_000 }), JSON.stringify({ token: 'old', expiresAt: 'tomorrow' })]) {
    storage(value)
    assert.equal(readSession(), null)
  }
})
test('only a token and expiration are persisted; sign out clears the session', () => {
  const values = storage()
  const session = { token: 'temporary-test-token', expiresAt: Date.now() + 60_000 }
  storeSession(session)
  assert.deepEqual(readSession(), session)
  assert.deepEqual(Object.keys(JSON.parse(values.get('focusspot.session.v1')!)), ['token', 'expiresAt'])
  storeSession(null)
  assert.equal(readSession(), null)
})
test('blocked browser storage does not break session operations', () => {
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('Storage blocked') } })
  assert.equal(readSession(), null)
  assert.doesNotThrow(() => storeSession({ token: 'temporary-test-token', expiresAt: Date.now() + 60_000 }))
  assert.doesNotThrow(() => storeSession(null))
})
