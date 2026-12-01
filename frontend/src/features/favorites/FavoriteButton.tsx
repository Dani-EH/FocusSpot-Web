import Button from '@mui/material/Button'
import { useAction } from '../../lib/hooks.ts'
import { GraphQLRequestError } from '../../lib/api-error.ts'
import { getAccessToken } from '../../lib/http.ts'
import { Feedback } from '../../components/Workspace.tsx'
import { useAppDispatch, useAppSelector } from '../../store/hooks.ts'
import { useAuth } from '../auth/AuthContext.ts'
import { addFavorite, removeFavorite } from './api.ts'
import { fetchFavorites } from './favoritesSlice.ts'

export default function FavoriteButton({ venueId, onChanged }: { venueId: number; onChanged?: () => void }) {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const ownerId = user?.id
  const saved = useAppSelector(({ favorites }) => favorites.ownerId === ownerId && favorites.ids.includes(venueId))
  const loading = useAppSelector(({ favorites }) => favorites.ownerId !== ownerId || Boolean(favorites.requestId))
  const error = useAppSelector(({ favorites }) => favorites.ownerId === ownerId ? favorites.error : undefined)
  const action = useAction()
  if (!user) return <Button href="#/login" variant="outlined">Sign in to save this place</Button>
  const userId = user.id

  function reload() {
    void dispatch(fetchFavorites(userId))
  }

  async function toggle() {
    const token = getAccessToken()
    if (!token) return
    if (saved) await removeFavorite(venueId)
    else {
      try {
        await addFavorite(venueId)
      } catch (error) {
        if (!(error instanceof GraphQLRequestError && error.code === 'CONFLICT')) throw error
      }
    }
    if (token === getAccessToken()) {
      reload()
      onChanged?.()
    }
  }

  return <div className="favorite-control"><Feedback error={action.error} />
    {error ? <Button onClick={reload}>Retry saved places</Button> : <Button variant={saved ? 'outlined' : 'contained'} disabled={loading || action.busy} onClick={() => { void action.run(toggle) }} aria-pressed={saved}>{action.busy ? 'Saving…' : loading ? 'Checking saved places…' : saved ? 'Remove from saved places' : 'Save place'}</Button>}
  </div>
}
