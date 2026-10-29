import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Pagination from '@mui/material/Pagination'
import Skeleton from '@mui/material/Skeleton'
import VenueCard from './VenueCard.tsx'
import VenueDetails from './VenueDetails.tsx'
import VenueFilters, { SearchForm } from './VenueFilters.tsx'
import { useConditionClock, useVenues } from './useVenues.ts'
import type { Venue, VenueFilters as Filters } from './types.ts'

const initialFilters: Filters = { search: '', city: '', type: '', noiseLevel: '', crowdingLevel: '', availability: '', hasWifi: false, hasPowerOutlets: false, page: 1 }
const noVenues: Venue[] = []

export default function ExplorePage() {
  const [filters, setFilters] = useState(initialFilters)
  const [searchVersion, setSearchVersion] = useState(0)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const { data, error, loading, retry } = useVenues(filters)
  const venues = data?.items || noVenues
  const now = useConditionClock(venues)
  const filtered = Boolean(filters.search || filters.city || filters.type || filters.noiseLevel || filters.crowdingLevel || filters.availability || filters.hasWifi || filters.hasPowerOutlets)
  function updateFilters(patch: Partial<Filters>) {
    setFilters(current => ({ ...current, ...patch, page: 1 }))
  }
  function reset() {
    setFilters(initialFilters)
    setSearchVersion(value => value + 1)
  }
  return <>
    <div className="page-width">
      <section className="intro" aria-labelledby="intro-title">
        <div><h1 id="intro-title">A little less noise.<br /><span>A lot more focus.</span></h1>
          <p>Find cafés, libraries and coworking spaces that fit the way you work.</p></div>
        <aside className="intro-note"><h2>Good focus starts with the right place.</h2><p>Check Wi-Fi, power outlets and the latest staff-confirmed conditions.</p></aside>
      </section>
      <SearchForm key={searchVersion} filters={filters} onChange={updateFilters} />
      <section id="explore" className="explore" aria-labelledby="explore-title">
        <div className="explore-heading"><div><h2 id="explore-title">Explore places</h2><p>Find a space for your next study session.</p></div>
          {filtered ? <Button onClick={reset}>Clear filters</Button> : null}</div>
        <VenueFilters filters={filters} onChange={updateFilters} />
        <p className="results-status" role="status" aria-live="polite">{loading ? 'Finding places…' : error ? 'Places unavailable' : `${data?.total || 0} ${data?.total === 1 ? 'place' : 'places'} found`}</p>
        {loading ? <div className="venue-grid" aria-label="Loading places" aria-busy="true">{[1, 2, 3].map(value => <div className="venue-card skeleton-card" key={value}><Skeleton variant="rounded" height={176} /><Skeleton width="70%" height={36} /><Skeleton width="45%" /><Skeleton height={70} /><Skeleton height={120} /><Skeleton variant="rounded" height={40} /></div>)}</div> : null}
        {error ? <Alert severity="error" action={<Button color="inherit" onClick={retry}>Try again</Button>}>{error}</Alert> : null}
        {!loading && !error && venues.length === 0 ? <div className="empty-state">
          <h3>{filtered ? 'No places match just yet.' : filters.page > 1 ? 'No places on this page.' : 'Your next focus spot is on its way.'}</h3>
          <p>{filtered ? 'Try adjusting your filters, or clear them to see all places.' : filters.page > 1 ? 'The list may have changed. Return to the first page to see available places.' : 'There aren’t any places listed yet. Check back soon to find somewhere to study or work.'}</p>
          {filtered || filters.page > 1 ? <Button variant="outlined" onClick={reset}>{filtered ? 'Clear filters' : 'Back to first page'}</Button> : <Button variant="outlined" onClick={retry}>Refresh places</Button>}
        </div> : null}
        {venues.length > 0 ? <div className="venue-grid">{venues.map(venue => <VenueCard key={venue.id} venue={venue} now={now} onOpen={setSelectedId} />)}</div> : null}
        {data && data.total > data.limit ? <div className="pagination"><Pagination count={Math.ceil(data.total / data.limit)} page={filters.page} onChange={(_event, page) => setFilters(current => ({ ...current, page }))} color="primary" shape="rounded" variant="outlined" /></div> : null}
      </section>
    </div>
    <VenueDetails key={selectedId} id={selectedId} onClose={() => setSelectedId(null)} />
  </>
}
