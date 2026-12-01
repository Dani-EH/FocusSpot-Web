import { queryGraphQL } from '../../lib/graphql.ts'
import type { Page, PlaceInput, Suggestion } from '../../lib/models.ts'

const fields = `
  id name address city type description hasWifi hasPowerOutlets imageUrl
  submittedById status createdAt reviewedAt reviewNote approvedVenueId
`

export async function listMySuggestions(page: number, status: string, signal: AbortSignal) {
  const data = await queryGraphQL<{ mySuggestions: Page<Suggestion> }>(`
    query ListMySuggestions($filters: SuggestionFilters!) {
      mySuggestions(filters: $filters) { total page limit items { ${fields} } }
    }
  `, { filters: { page, limit: 10, ...(status ? { status } : {}) } }, signal, true)
  return data.mySuggestions
}

export async function getMySuggestion(id: number, signal: AbortSignal) {
  const data = await queryGraphQL<{ mySuggestion: Suggestion }>(`
    query MySuggestionDetails($id: Int!) { mySuggestion(id: $id) { ${fields} } }
  `, { id }, signal, true)
  return data.mySuggestion
}

export function submitSuggestion(input: PlaceInput) {
  return queryGraphQL('mutation SubmitSuggestion($input: SuggestionInput!) { submitSuggestion(input: $input) { id status } }', { input }, undefined, true)
}

export function updateMySuggestion(id: number, input: Partial<PlaceInput>) {
  return queryGraphQL(`
    mutation UpdateMySuggestion($id: Int!, $input: UpdateSuggestionInput!) {
      updateMySuggestion(id: $id, input: $input) { id status }
    }
  `, { id, input }, undefined, true)
}

export function withdrawMySuggestion(id: number) {
  return queryGraphQL<{ withdrawMySuggestion: boolean }>(
    'mutation WithdrawMySuggestion($id: Int!) { withdrawMySuggestion(id: $id) }',
    { id }, undefined, true,
  )
}
