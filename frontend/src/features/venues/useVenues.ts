import { useEffect, useState } from 'react'
import { getVenue, listVenues, venueError } from './api.ts'
import { CONDITION_TTL_MS } from './conditions.ts'
import { errorMessage } from '../../lib/http.ts'
import type { Venue, VenueFilters, VenueList } from './types.ts'

export function useVenues(filters: VenueFilters) {
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([filters, attempt])
  const [result, setResult] = useState<{ key: string; data?: VenueList; error?: string }>()

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const data = await listVenues(filters, controller.signal)
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, error: errorMessage(error) })
      }
    }
    void load()
    return () => controller.abort()
  }, [filters, key])

  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: result?.key !== key,
    retry: () => setAttempt(value => value + 1),
  }
}

export function useVenue(id: number | null) {
  const [attempt, setAttempt] = useState(0)
  const key = `${id}:${attempt}`
  const [result, setResult] = useState<{ key: string; data?: Venue; error?: string }>()
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    async function load(venueId: number) {
      try {
        const data = await getVenue(venueId, controller.signal)
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, error: venueError(error) })
      }
    }
    void load(id)
    return () => controller.abort()
  }, [id, key])
  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: Boolean(id) && result?.key !== key,
    retry: () => setAttempt(value => value + 1),
  }
}

export function useConditionClock(venues: Venue[]) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0)
    return () => window.clearTimeout(timer)
  }, [venues])
  useEffect(() => {
    const current = Date.now()
    let delay = 30_000
    for (const venue of venues) {
      const age = current - Date.parse(venue.conditions.confirmedAt || '')
      if (Number.isFinite(age) && age >= 0) {
        const unit = age < CONDITION_TTL_MS ? 60_000 : CONDITION_TTL_MS
        delay = Math.min(delay, unit - age % unit)
      }
    }
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, delay))
    return () => window.clearTimeout(timer)
  }, [venues, now])
  return now
}
