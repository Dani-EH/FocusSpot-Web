import { useState } from 'react'
import Button from '@mui/material/Button'
import Icon from '../../components/Icon.tsx'
import { confirmationLabel, conditionValues, getFreshness } from './conditions.ts'
import { venueTypeLabels } from './types.ts'
import type { Venue } from './types.ts'

export function VenueImage({ venue }: { venue: Venue }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const imageUrl = venue.imageUrl && /^https?:\/\//i.test(venue.imageUrl) ? venue.imageUrl : null
  const canLoad = Boolean(imageUrl && imageUrl !== failedUrl)
  const loaded = canLoad && loadedUrl === imageUrl
  return <div className="venue-visual">
    <div className="venue-placeholder" aria-hidden={loaded} aria-label={`${venueTypeLabels[venue.type]} — ${canLoad ? 'photo loading' : 'no photo available'}`}>
      <Icon name={venue.type === 'CAFE' ? 'cafe' : venue.type === 'LIBRARY' ? 'library' : 'building'} />
      <span>{venueTypeLabels[venue.type]}</span>
    </div>
    {canLoad && imageUrl ? <img className="venue-image" data-loaded={loaded} src={imageUrl} alt={venue.name} aria-hidden={!loaded} loading="lazy" referrerPolicy="no-referrer" onLoad={() => setLoadedUrl(imageUrl)} onError={() => setFailedUrl(imageUrl)} /> : null}
  </div>
}

export function VenueAmenities({ venue, compact = false }: { venue: Venue; compact?: boolean }) {
  return <div className="amenities">
    <span className={venue.hasWifi ? '' : 'unavailable'}><Icon name="wifi" />{venue.hasWifi ? compact ? 'Wi-Fi' : 'Wi-Fi available' : 'No Wi-Fi listed'}</span>
    <span className={venue.hasPowerOutlets ? '' : 'unavailable'}><Icon name="power" />{venue.hasPowerOutlets ? compact ? 'Power outlets' : 'Power outlets available' : 'No power outlets listed'}</span>
  </div>
}

export function VenueConditions({ venue, now, compact = false }: { venue: Venue; now: number; compact?: boolean }) {
  const freshness = getFreshness(venue.conditions, now)
  const values = conditionValues(venue.conditions, freshness)
  const timestamp = venue.conditions.confirmedAt
  const status = freshness === 'UNVERIFIED' ? 'unverified' : 'confirmed'
  return <div className={`venue-conditions${compact ? ' venue-conditions-card' : ''}`} data-freshness={status}>
    <div className={`confirmation confirmation-${status}`}>
      <span className="status-dot" />
      <div>
        {status === 'confirmed' && timestamp ? <strong><time dateTime={timestamp} title={new Date(timestamp).toLocaleString()}>{confirmationLabel(timestamp, now)}</time></strong> : <><strong>Unverified</strong><span>Conditions not yet confirmed</span></>}
      </div>
    </div>
    <dl className="condition-list">
      <div><dt>Noise</dt><dd>{values.noise}</dd></div>
      <div><dt>Crowding</dt><dd>{values.crowding}</dd></div>
      <div><dt>Seats</dt><dd>{values.seats}</dd></div>
    </dl>
  </div>
}

export default function VenueCard({ venue, now, onOpen }: { venue: Venue; now: number; onOpen: (id: number) => void }) {
  return <article className="venue-card" aria-labelledby={`venue-${venue.id}`}>
    <div className={`venue-card-media venue-card-media-${venue.type.toLowerCase()}`}>
      <VenueImage venue={venue} />
      <span className="venue-card-type">{venueTypeLabels[venue.type]}</span>
    </div>
    <div className="venue-card-body">
      <h3 id={`venue-${venue.id}`}>{venue.name}</h3>
      <p className="venue-location"><Icon name="pin" />{venue.city}</p>
      <p className="venue-description">{venue.description || `${venueTypeLabels[venue.type]} in ${venue.city}. View details for the address and latest conditions.`}</p>
      <VenueAmenities venue={venue} compact />
      <VenueConditions venue={venue} now={now} compact />
      <Button variant="outlined" fullWidth endIcon={<Icon name="arrow-right" />} onClick={() => onOpen(venue.id)} aria-label={`View details for ${venue.name}`}>View details</Button>
    </div>
  </article>
}
