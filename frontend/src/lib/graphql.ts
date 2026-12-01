import { GraphQLRequestError } from './api-error.ts'
import { api, getAccessToken, privateApi } from './http.ts'
export { GraphQLRequestError } from './api-error.ts'

interface GraphQLResponse<T> {
  data?: T | null
  errors?: { extensions?: { code?: string } }[]
}

export async function queryGraphQL<T>(query: string, variables: object, signal?: AbortSignal, authenticated = false): Promise<T> {
  const token = authenticated ? getAccessToken() : null
  const client = authenticated ? privateApi : api
  const { data } = await client.post<GraphQLResponse<T>>('/graphql', { query, variables }, { signal })
  if (data.errors?.length || !data.data) {
    const code = data.errors?.[0]?.extensions?.code
    if (!signal?.aborted && token && token === getAccessToken()) {
      if (code === 'UNAUTHENTICATED') window.dispatchEvent(new Event('focusspot:session-expired'))
      if (code === 'FORBIDDEN') window.dispatchEvent(new Event('focusspot:access-changed'))
    }
    throw new GraphQLRequestError(code)
  }
  return data.data
}
