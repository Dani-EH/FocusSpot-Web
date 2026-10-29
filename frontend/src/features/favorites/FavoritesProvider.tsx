import { useMemo } from 'react'
import type { ReactNode } from 'react'
import axios from 'axios'
import { allPages, privateApi } from '../../lib/http.ts'
import { useResource } from '../../lib/hooks.ts'
import type { Favorite } from '../../lib/models.ts'
import { useAuth } from '../auth/AuthContext.ts'
import { FavoritesContext } from './FavoritesContext.ts'

const loadFavorites = (signal: AbortSignal) => allPages<Favorite>('/favorites', signal)
export default function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const resource = useResource(user ? '/favorites-index' : null, loadFavorites)
  const ids = useMemo(() => new Set(resource.data?.map(item => item.venue.id)), [resource.data])
  async function toggle(id: number, saved: boolean) {
    if (saved) await privateApi.delete(`/favorites/${id}`)
    else {
      try { await privateApi.post('/favorites', { venueId: id }) }
      catch (error) { if (!(axios.isAxiosError(error) && error.response?.status === 409)) throw error }
    }
    resource.reload()
  }
  return <FavoritesContext.Provider value={{ ids, loading: resource.loading, error: resource.error, reload: resource.reload, toggle }}>{children}</FavoritesContext.Provider>
}
