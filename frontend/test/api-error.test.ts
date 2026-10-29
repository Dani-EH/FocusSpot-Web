import assert from 'node:assert/strict'
import { test } from 'node:test'
import { errorMessage } from '../src/lib/api-error.ts'

function failure(status: number, message?: unknown) {
  return { isAxiosError: true, response: { status, data: { message } } }
}

test('distinguishes timeout, network, and server failures without exposing server details', () => {
  assert.match(errorMessage({ isAxiosError: true, code: 'ECONNABORTED' }), /too long/)
  assert.match(errorMessage({ isAxiosError: true, code: 'ETIMEDOUT' }), /too long/)
  assert.match(errorMessage({ isAxiosError: true }), /connection/)
  assert.equal(errorMessage(failure(500, 'secret database details')), 'The service is temporarily unavailable. Please try again.')
})

test('empty or malformed validation messages still produce a usable error', () => {
  for (const message of ['', '   ', [], [null, 42, ' '], {}]) {
    assert.match(errorMessage(failure(400, message)), /invalid/)
  }
  assert.equal(errorMessage(failure(400, [' Email is required ', null, 'Password is required'])), 'Email is required. Password is required')
  assert.match(errorMessage(failure(409)), /conflicts/)
  assert.match(errorMessage(failure(404)), /no longer available/)
  assert.match(errorMessage(failure(401)), /sign in/)
  assert.match(errorMessage(failure(429)), /wait/)
})
