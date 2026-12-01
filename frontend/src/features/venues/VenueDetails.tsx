import { useMemo } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Icon from '../../components/Icon.tsx'
import { VenueAmenities, VenueConditions, VenueImage } from './VenueCard.tsx'
import { useConditionClock, useVenue } from './useVenues.ts'
import type { Venue } from './types.ts'
import { venueTypeLabels } from './types.ts'
import FavoriteButton from '../favorites/FavoriteButton.tsx'
import BusyTimes from './BusyTimes.tsx'

const noVenues: Venue[] = []

export default function VenueDetails({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { data: venue, error, loading, retry } = useVenue(id)
  const clockVenues = useMemo(() => venue ? [venue] : noVenues, [venue])
  const now = useConditionClock(clockVenues)
  return <Dialog open={Boolean(id)} onClose={onClose} aria-labelledby="venue-details-title" scroll="paper">
    <DialogTitle id="venue-details-title">{venue?.name || 'Place details'}</DialogTitle>
    <DialogContent dividers>
      {loading ? <div className="detail-loading" role="status"><CircularProgress size={28} /><p>Loading place details…</p></div> : null}
      {error ? <Alert severity="error" action={<Button color="inherit" onClick={retry}>Retry</Button>}>{error}</Alert> : null}
      {venue ? <div className="venue-detail-body">
        <VenueImage venue={venue} />
        <p className="detail-type">{venueTypeLabels[venue.type]}</p>
        <FavoriteButton venueId={venue.id} />
        <p className="venue-location"><Icon name="pin" /><span>{venue.address}, {venue.city}</span></p>
        {venue.description ? <p>{venue.description}</p> : null}
        <VenueAmenities venue={venue} />
        <h3>Latest conditions</h3>
        <VenueConditions venue={venue} now={now} />
        {venue.conditions.notes ? <div className="staff-note"><strong>Last staff note</strong><p>{venue.conditions.notes}</p></div> : null}
        {venue.conditions.confirmedAt && Number.isFinite(Date.parse(venue.conditions.confirmedAt)) ? <p className="detail-help">Last condition update: <time dateTime={venue.conditions.confirmedAt}>{new Date(venue.conditions.confirmedAt).toLocaleString()}</time></p> : null}
        <BusyTimes key={venue.id} venueId={venue.id} />
      </div> : null}
    </DialogContent>
    <DialogActions><Button onClick={onClose}>Close details</Button></DialogActions>
  </Dialog>
}
