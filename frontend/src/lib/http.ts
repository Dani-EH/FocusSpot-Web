import axios from 'axios'
export { errorMessage } from './api-error.ts'

const settings = { baseURL: `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`, timeout: 10_000 }
export const api = axios.create(settings)
export const privateApi = axios.create(settings)
let token: string | null = null
export function setAccessToken(value: string | null) { token = value }
export function getAccessToken() { return token }
privateApi.interceptors.request.use(config => {
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
privateApi.interceptors.response.use(response => response, error => {
  // A wrong current password is a form error, not an expired login.
  const sameSession = token && error.config?.headers?.Authorization === `Bearer ${token}`
  if (sameSession && error.response?.status === 401 && error.config?.url !== '/users/me/password') window.dispatchEvent(new Event('focusspot:session-expired'))
  if (sameSession && error.response?.status === 403) window.dispatchEvent(new Event('focusspot:access-changed'))
  return Promise.reject(error)
})

export async function allPages<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const items: T[] = []
  for (let page = 1; ; page++) {
    const { data } = await privateApi.get<{ items: T[]; total: number }>(path, { params: { page, limit: 100 }, signal })
    items.push(...data.items)
    if (items.length >= data.total || data.items.length === 0) return items
  }
}
