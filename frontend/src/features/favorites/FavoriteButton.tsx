import Button from '@mui/material/Button'
import { useAction } from '../../lib/hooks.ts'
import { Feedback } from '../../components/Workspace.tsx'
import { useAuth } from '../auth/AuthContext.ts'
import { useFavorites } from './FavoritesContext.ts'

export default function FavoriteButton({ venueId, onChanged }: { venueId: number; onChanged?: () => void }) {
  const { user } = useAuth()
  const favorites = useFavorites()
  const action = useAction()
  if (!user) return <Button href="#/login" variant="outlined">Sign in to save this place</Button>
  const saved = favorites.ids.has(venueId)
  return <div className="favorite-control"><Feedback error={action.error} />
    {favorites.error ? <Button onClick={favorites.reload}>Retry saved places</Button> : <Button variant={saved ? 'outlined' : 'contained'} disabled={favorites.loading || action.busy} onClick={() => { void action.run(async () => { await favorites.toggle(venueId, saved); onChanged?.() }) }} aria-pressed={saved}>{action.busy ? 'Saving…' : favorites.loading ? 'Checking saved places…' : saved ? 'Remove from saved places' : 'Save place'}</Button>}
  </div>
}
