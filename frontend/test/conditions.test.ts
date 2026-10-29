import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CONDITION_TTL_MS, confirmationLabel, conditionValues, getFreshness } from '../src/features/venues/conditions.ts'
import type { VenueConditions } from '../src/features/venues/types.ts'

const now = Date.parse('2026-10-22T12:00:00Z')
const conditions: VenueConditions = {
  noiseLevel: 'QUIET', crowdingLevel: 'LOW', availability: 'AVAILABLE',
  notes: 'Upstairs', confirmedAt: new Date(now).toISOString(), freshness: 'CURRENT',
}

test('a confirmation becomes stale at exactly one hour even if the API response said current', () => {
  assert.equal(getFreshness(conditions, now + CONDITION_TTL_MS - 1), 'CURRENT')
  assert.equal(getFreshness(conditions, now + CONDITION_TTL_MS), 'STALE')
  assert.equal(getFreshness(conditions, now + CONDITION_TTL_MS + 1), 'STALE')
  assert.equal(conditions.confirmedAt, new Date(now).toISOString())
})

test('missing, invalid and future timestamps never appear verified', () => {
  for (const confirmedAt of [null, 'invalid', new Date(now + 1).toISOString()]) {
    const value = { ...conditions, confirmedAt }
    assert.equal(getFreshness(value, now), 'UNVERIFIED')
    assert.deepEqual(conditionValues(value, 'UNVERIFIED'), { noise: 'Unknown', crowding: 'Unknown', seats: 'Unknown' })
  }
})

test('the frontend does not upgrade a server-declared stale or unverified report', () => {
  assert.equal(getFreshness({ ...conditions, freshness: 'STALE' }, now), 'STALE')
  assert.equal(getFreshness({ ...conditions, freshness: 'UNVERIFIED' }, now), 'UNVERIFIED')
})

test('stale reports preserve last known values without inventing missing conditions', () => {
  assert.deepEqual(conditionValues(conditions, 'STALE'), { noise: 'Quiet', crowding: 'Low', seats: 'Available' })
  assert.deepEqual(conditionValues({ ...conditions, noiseLevel: null }, 'CURRENT'), { noise: 'Unknown', crowding: 'Low', seats: 'Available' })
})

test('confirmation labels handle missing timestamps and elapsed time accurately', () => {
  assert.equal(confirmationLabel(null, now), 'Conditions not yet confirmed')
  assert.equal(confirmationLabel('invalid', now), 'Conditions not yet confirmed')
  assert.equal(confirmationLabel(new Date(now + 1).toISOString(), now), 'Conditions not yet confirmed')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 59_999), 'Updated just now')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 60_000), 'Updated 1 min ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 15 * 60_000), 'Updated 15 mins ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + CONDITION_TTL_MS - 1), 'Updated 59 mins ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + CONDITION_TTL_MS), 'Updated 1 hour ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 2 * CONDITION_TTL_MS - 1), 'Updated 1 hour ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 2 * CONDITION_TTL_MS), 'Updated 2 hours ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 3 * CONDITION_TTL_MS), 'Updated 3 hours ago')
  assert.equal(confirmationLabel(conditions.confirmedAt, now + 24 * CONDITION_TTL_MS), 'Updated 24 hours ago')
})
