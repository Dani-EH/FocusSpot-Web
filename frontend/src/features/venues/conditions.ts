import type { Freshness, VenueConditions } from './types.ts'

export const CONDITION_TTL_MS = 60 * 60 * 1000

export function getFreshness(conditions: VenueConditions, now: number): Freshness {
  const confirmedAt = conditions.confirmedAt ? Date.parse(conditions.confirmedAt) : NaN
  const age = now - confirmedAt
  if (!Number.isFinite(age) || age < 0) return 'UNVERIFIED'
  if (age >= CONDITION_TTL_MS || conditions.freshness === 'STALE') return 'STALE'
  return conditions.freshness === 'CURRENT' ? 'CURRENT' : 'UNVERIFIED'
}

export function confirmationLabel(confirmedAt: string | null, now: number): string {
  const age = confirmedAt ? now - Date.parse(confirmedAt) : NaN
  if (!Number.isFinite(age) || age < 0) return 'Conditions not yet confirmed'
  if (age < 60_000) return 'Updated just now'
  const minutes = Math.floor(age / 60_000)
  if (minutes < 60) return `Updated ${minutes} ${minutes === 1 ? 'min' : 'mins'} ago`
  const hours = Math.floor(minutes / 60)
  return `Updated ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
}

export function conditionValues(conditions: VenueConditions, freshness: Freshness) {
  if (freshness === 'UNVERIFIED') return { noise: 'Unknown', crowding: 'Unknown', seats: 'Unknown' }
  return {
    noise: conditions.noiseLevel ? { QUIET: 'Quiet', MODERATE: 'Moderate', LOUD: 'Loud' }[conditions.noiseLevel] : 'Unknown',
    crowding: conditions.crowdingLevel ? { LOW: 'Low', MODERATE: 'Moderate', HIGH: 'High' }[conditions.crowdingLevel] : 'Unknown',
    seats: conditions.availability ? { AVAILABLE: 'Available', LIMITED: 'Limited', FULL: 'Full' }[conditions.availability] : 'Unknown',
  }
}
