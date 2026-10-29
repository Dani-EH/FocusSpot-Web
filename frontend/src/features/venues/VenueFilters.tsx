import type { FormEvent } from 'react'
import { useState } from 'react'
import Button from '@mui/material/Button'
import Switch from '@mui/material/Switch'
import Icon from '../../components/Icon.tsx'
import type { Availability, CrowdingLevel, NoiseLevel, VenueFilters as Filters, VenueType } from './types.ts'

const types: { value: VenueType | ''; label: string }[] = [
  { value: '', label: 'All places' }, { value: 'CAFE', label: 'Cafés' },
  { value: 'LIBRARY', label: 'Libraries' }, { value: 'COWORKING', label: 'Coworking' },
  { value: 'OTHER', label: 'Other' },
]

export function SearchForm({ filters, onChange }: { filters: Filters; onChange: (patch: Partial<Filters>) => void }) {
  const [search, setSearch] = useState(filters.search)
  const [city, setCity] = useState(filters.city)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onChange({ search: search.trim(), city: city.trim() })
  }
  return <form className="search-form" role="search" onSubmit={submit}>
    <label htmlFor="place-search">Search places
      <span className="search-input"><Icon name="search" /><input id="place-search" type="search" maxLength={150} value={search} onChange={event => setSearch(event.target.value)} placeholder="Café, library, coworking space…" /></span>
    </label>
    <label htmlFor="city-search">City
      <span className="search-input"><Icon name="pin" /><input id="city-search" type="search" maxLength={100} value={city} onChange={event => setCity(event.target.value)} placeholder="e.g. Beirut" /></span>
    </label>
    <Button type="submit" variant="contained">Search</Button>
  </form>
}

export default function VenueFilters({ filters, onChange }: { filters: Filters; onChange: (patch: Partial<Filters>) => void }) {
  return <>
    <div className="filter-bar">
      <div className="type-filters" role="group" aria-label="Place type">
        {types.map(type => <Button key={type.value} variant={filters.type === type.value ? 'contained' : 'outlined'} aria-pressed={filters.type === type.value} onClick={() => onChange({ type: type.value })}>{type.label}</Button>)}
      </div>
      <div className="amenity-filters">
        <label className="amenity-filter"><Icon name="wifi" /><span>Wi-Fi</span><Switch size="small" checked={filters.hasWifi} onChange={event => onChange({ hasWifi: event.target.checked })} slotProps={{ input: { 'aria-label': 'Only places with Wi-Fi' } }} /></label>
        <label className="amenity-filter"><Icon name="power" /><span>Power outlets</span><Switch size="small" checked={filters.hasPowerOutlets} onChange={event => onChange({ hasPowerOutlets: event.target.checked })} slotProps={{ input: { 'aria-label': 'Only places with power outlets' } }} /></label>
      </div>
    </div>
    <div className="condition-filters" role="group" aria-label="Venue conditions" aria-describedby="condition-filter-help">
      <div><label htmlFor="noise-filter">Noise level</label>
        <select id="noise-filter" value={filters.noiseLevel} onChange={event => onChange({ noiseLevel: event.target.value as NoiseLevel | '' })}>
          <option value="">Any noise level</option>
          <option value="QUIET">Quiet</option><option value="MODERATE">Moderate</option><option value="LOUD">Loud</option>
        </select>
      </div>
      <div><label htmlFor="crowding-filter">Crowding level</label>
        <select id="crowding-filter" value={filters.crowdingLevel} onChange={event => onChange({ crowdingLevel: event.target.value as CrowdingLevel | '' })}>
          <option value="">Any crowding level</option>
          <option value="LOW">Low</option><option value="MODERATE">Moderate</option><option value="HIGH">High</option>
        </select>
      </div>
      <div><label htmlFor="availability-filter">Availability</label>
        <select id="availability-filter" value={filters.availability} onChange={event => onChange({ availability: event.target.value as Availability | '' })}>
          <option value="">Any availability</option>
          <option value="AVAILABLE">Available</option><option value="LIMITED">Limited</option><option value="FULL">Full</option>
        </select>
      </div>
    </div>
    <p className="condition-filter-help" id="condition-filter-help">Filters use the latest reported conditions. Check each place’s last update time.</p>
  </>
}
