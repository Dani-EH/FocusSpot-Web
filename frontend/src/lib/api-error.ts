import axios from 'axios'

export class GraphQLRequestError extends Error {
  readonly code?: string

  constructor(code?: string) {
    super('GraphQL request failed')
    this.code = code
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof GraphQLRequestError) {
    switch (error.code) {
      case 'UNAUTHENTICATED': return 'Please sign in again to continue.'
      case 'FORBIDDEN': return 'You no longer have access to this action.'
      case 'NOT_FOUND': return 'This item is no longer available. Refresh the list to continue.'
      case 'BAD_REQUEST':
      case 'BAD_USER_INPUT': return 'Some details are invalid. Check your entries and try again.'
      case 'CONFLICT': return 'This action conflicts with a recent change. Refresh and try again.'
      default: return 'The service is temporarily unavailable. Please try again.'
    }
  }
  if (!axios.isAxiosError(error)) return 'Something went wrong. Please try again.'
  if (!error.response) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'FocusSpot took too long to respond. Please try again.'
    return 'Cannot reach FocusSpot. Check your connection and try again.'
  }
  const status = error.response.status
  if (status === 429) return 'Too many attempts. Please wait a moment before trying again.'
  if (status === 403) return 'You no longer have access to this action. Refresh to check your permissions.'
  if (status >= 500) return 'The service is temporarily unavailable. Please try again.'
  const message: unknown = error.response.data?.message
  const messages = (Array.isArray(message) ? message : [message])
    .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    .map(item => item.trim())
  if (messages.length) return messages.join('. ')
  if (status === 401) return 'Please sign in again to continue.'
  if (status === 404) return 'This item is no longer available. Refresh the list to continue.'
  if (status === 409) return 'This action conflicts with a recent change. Refresh and try again.'
  if (status === 400 || status === 422) return 'Some details are invalid. Check your entries and try again.'
  return 'The request could not be completed. Please try again.'
}
