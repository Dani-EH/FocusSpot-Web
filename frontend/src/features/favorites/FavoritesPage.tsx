import { useCallback, useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import { EmptyState, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import { useResource } from '../../lib/hooks.ts'
import VenueCard from '../venues/VenueCard.tsx'
import VenueDetails from '../venues/VenueDetails.tsx'
import { useConditionClock } from '../venues/useVenues.ts'
import FavoriteButton from './FavoriteButton.tsx'
import { listFavorites } from './api.ts'

export default function FavoritesPage() {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number | null>(null)
  const load = useCallback((signal: AbortSignal) => listFavorites(page, 9, signal), [page])
  const resource = useResource(`favorites:${page}`, load)
  const venues = useMemo(() => resource.data?.items.map(item => item.venue) || [], [resource.data])
  const now = useConditionClock(venues)
  return <div className="workspace"><PageHeading title="Saved places" description="A little collection of places that work for you." action={<Button href="#/explore" variant="outlined">Explore places</Button>} />
    <ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title="Make room for your favorites." action={<Button href="#/explore" variant="contained">Find a place</Button>}>Save a place from its details to find it here later.</EmptyState> : null}
    <div className="venue-grid">{resource.data?.items.map(item => <div className="saved-venue" key={item.id}><VenueCard venue={item.venue} now={now} onOpen={setSelected} /><FavoriteButton venueId={item.venue.id} onChanged={resource.reload} /></div>)}</div>
    <PageControls data={resource.data} page={page} onChange={setPage} />
    <VenueDetails key={selected} id={selected} onClose={() => setSelected(null)} />
  </div>
}
