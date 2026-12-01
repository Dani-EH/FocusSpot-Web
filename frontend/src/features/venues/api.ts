import { errorMessage } from '../../lib/http.ts'
import { GraphQLRequestError, queryGraphQL } from '../../lib/graphql.ts'
import type { VenueFilters, VenueList, Venue } from './types.ts'

export const venueFields = `
  id name type description address city hasWifi hasPowerOutlets imageUrl
  conditions { noiseLevel crowdingLevel availability notes confirmedAt freshness }
`

export async function listVenues(filters: VenueFilters, signal: AbortSignal) {
  const data = await queryGraphQL<{ venues: VenueList }>(`
    query ExploreVenues($filters: VenueFilters!) {
      venues(filters: $filters) { total page limit items { ${venueFields} } }
    }
  `, {
    filters: {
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
  }, signal)
  return data.venues
}

export async function getVenue(id: number, signal: AbortSignal) {
  const data = await queryGraphQL<{ venue: Venue }>(`
    query VenueDetails($id: Int!) { venue(id: $id) { ${venueFields} } }
  `, { id }, signal)
  return data.venue
}

export function venueError(error: unknown): string {
  if (error instanceof GraphQLRequestError && error.code === 'NOT_FOUND') {
    return 'This place is no longer available. Close these details and refresh the list.'
  }
  return errorMessage(error)
}
