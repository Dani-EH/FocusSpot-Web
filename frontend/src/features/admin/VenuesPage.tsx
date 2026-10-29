import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import { EmptyState, Feedback, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import PlaceForm from '../../components/PlaceForm.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { useResource } from '../../lib/hooks.ts'
import { privateApi } from '../../lib/http.ts'
import type { ManagedVenue, Page } from '../../lib/models.ts'
import type { VenueFilters as Filters } from '../venues/types.ts'
import VenueFilters, { SearchForm } from '../venues/VenueFilters.tsx'
import VenueDetails from '../venues/VenueDetails.tsx'

const initial: Filters = { search: '', city: '', type: '', noiseLevel: '', crowdingLevel: '', availability: '', hasWifi: false, hasPowerOutlets: false, page: 1 }
export default function VenuesPage() {
  const [filters, setFilters] = useState(initial)
  const [searchVersion, setSearchVersion] = useState(0)
  const [editor, setEditor] = useState<ManagedVenue | 'new' | null>(null)
  const [visibility, setVisibility] = useState<ManagedVenue | null>(null)
  const [detail, setDetail] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const params = new URLSearchParams({ page: String(filters.page), limit: '10' })
  for (const [key, value] of Object.entries(filters)) if (key !== 'page' && value) params.set(key, String(value))
  const resource = useResource<Page<ManagedVenue>>(`/venues/manage?${params}`)
  function change(patch: Partial<Filters>) { setFilters(current => ({ ...current, ...patch, page: 1 })) }
  return <div className="workspace"><PageHeading title="Manage places" description="Keep venue details useful and decide which places appear in Explore." action={<Button variant="contained" onClick={() => setEditor('new')}>Add place</Button>} /><Feedback success={notice} />
    <SearchForm key={searchVersion} filters={filters} onChange={change} /><VenueFilters filters={filters} onChange={change} />
    <div className="workspace-toolbar"><p className="muted">Includes visible and hidden places.</p><Button onClick={() => { setFilters(initial); setSearchVersion(v => v + 1); resource.reload() }}>Reset and refresh</Button></div>
    <ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title="No places to show.">Add a place or adjust your filters.</EmptyState> : null}
    <div className="record-list">{resource.data?.items.map(venue => <article className="record-row" key={venue.id}><div className="record-main"><div className="record-title"><h2>{venue.name}</h2><span className={`status-tag ${venue.isActive ? 'status-approved' : ''}`}>{venue.isActive ? 'Visible' : 'Hidden'}</span></div><p>{venue.address}, {venue.city}</p><p className="muted">{venue.hasWifi ? 'Wi-Fi available' : 'No Wi-Fi listed'} · {venue.hasPowerOutlets ? 'Power available' : 'No power listed'}</p></div><div className="row-actions">{venue.isActive ? <Button onClick={() => setDetail(venue.id)}>View details</Button> : null}<Button onClick={() => setEditor(venue)}>Edit place</Button><Button onClick={() => setVisibility(venue)}>{venue.isActive ? 'Hide place' : 'Reactivate'}</Button></div></article>)}</div>
    <PageControls data={resource.data} page={filters.page} onChange={page => setFilters(current => ({ ...current, page }))} />
    {editor ? <Dialog open onClose={() => setEditor(null)} aria-labelledby="place-editor-title"><DialogTitle id="place-editor-title">{editor === 'new' ? 'Add a place' : `Edit ${editor.name}`}</DialogTitle><DialogContent dividers><p className="muted">Editing details preserves the last condition confirmation.</p><PlaceForm admin initial={editor === 'new' ? undefined : editor} isActive={editor === 'new' || editor.isActive} submitLabel={editor === 'new' ? 'Create place' : 'Save place details'} onSave={async values => { if (editor === 'new') await privateApi.post('/venues', values); else await privateApi.patch(`/venues/${editor.id}`, values); setEditor(null); setNotice('Place saved.'); resource.reload() }} /></DialogContent><DialogActions><Button onClick={() => setEditor(null)}>Cancel</Button></DialogActions></Dialog> : null}
    {visibility ? <ConfirmDialog title={visibility.isActive ? 'Hide this place?' : 'Reactivate this place?'} confirmLabel={visibility.isActive ? 'Hide place' : 'Reactivate place'} onClose={() => setVisibility(null)} onConfirm={async () => { await privateApi.patch(`/venues/${visibility.id}`, { isActive: !visibility.isActive }); setNotice(visibility.isActive ? 'Place hidden from browsing.' : 'Place is visible again.'); resource.reload() }}>{visibility.isActive ? `${visibility.name} will disappear from public browsing and saved-place lists. Existing details and confirmations are preserved.` : `${visibility.name} will be visible in public browsing again. Its previous confirmation time is preserved.`}</ConfirmDialog> : null}
    <VenueDetails key={detail} id={detail} onClose={() => setDetail(null)} />
  </div>
}
