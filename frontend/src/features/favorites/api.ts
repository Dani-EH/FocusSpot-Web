import { queryGraphQL } from '../../lib/graphql.ts'
import type { Favorite, Page } from '../../lib/models.ts'
import { venueFields } from '../venues/api.ts'

export async function listFavorites(page: number, limit: number, signal: AbortSignal) {
  const response = await queryGraphQL<{ favorites: Page<Favorite> }>(`
    query ListFavorites($page: Int!, $limit: Int!) {
      favorites(pagination: { page: $page, limit: $limit }) {
        total page limit items { id createdAt venue { ${venueFields} } }
      }
    }
  `, { page, limit }, signal, true)
  return response.favorites
}

export async function loadFavoriteVenueIds(signal: AbortSignal) {
  const ids: number[] = []
  for (let page = 1; ; page++) {
    const response = await queryGraphQL<{ favorites: { total: number; items: { venue: { id: number } }[] } }>(`
      query FavoriteVenueIds($page: Int!) {
        favorites(pagination: { page: $page, limit: 100 }) { total items { venue { id } } }
      }
    `, { page }, signal, true)
    const { items, total } = response.favorites
    ids.push(...items.map(item => item.venue.id))
    if (ids.length >= total || !items.length) return ids
  }
}

export function addFavorite(venueId: number) {
  return queryGraphQL('mutation AddFavorite($id: Int!) { addFavorite(venueId: $id) { id } }', { id: venueId }, undefined, true)
}

export function removeFavorite(venueId: number) {
  return queryGraphQL('mutation RemoveFavorite($id: Int!) { removeFavorite(venueId: $id) }', { id: venueId }, undefined, true)
}
