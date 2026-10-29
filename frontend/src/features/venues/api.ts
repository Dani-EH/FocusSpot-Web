import axios from 'axios'
import { api, errorMessage } from '../../lib/http.ts'
import type { VenueFilters, VenueList, Venue } from './types.ts'

export async function listVenues(filters: VenueFilters, signal: AbortSignal) {
  const { data } = await api.get<VenueList>('/venues', {
    signal,
    params: {
      search: filters.search || undefined,
      city: filters.city || undefined,
      type: filters.type || undefined,
      noiseLevel: filters.noiseLevel || undefined,
      crowdingLevel: filters.crowdingLevel || undefined,
      availability: filters.availability || undefined,
      hasWifi: filters.hasWifi || undefined,
      hasPowerOutlets: filters.hasPowerOutlets || undefined,
      page: filters.page,
      limit: 9,
    },
  })
  return data
}

export async function getVenue(id: number, signal: AbortSignal) {
  const { data } = await api.get<Venue>(`/venues/${encodeURIComponent(id)}`, { signal })
  return data
}

export function venueError(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return 'This place is no longer available. Close these details and refresh the list.'
  }
  return errorMessage(error)
}
