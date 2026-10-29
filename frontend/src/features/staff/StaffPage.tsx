import { useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import { SelectField, TextArea } from '../../components/FormField.tsx'
import { EmptyState, Feedback, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import { useAction, useResource } from '../../lib/hooks.ts'
import { privateApi } from '../../lib/http.ts'
import type { Assignment, Page } from '../../lib/models.ts'
import type { Venue } from '../venues/types.ts'
import { VenueConditions } from '../venues/VenueCard.tsx'
import { useConditionClock } from '../venues/useVenues.ts'

export default function StaffPage() {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Venue | null>(null)
  const [notice, setNotice] = useState('')
  const resource = useResource<Page<Assignment>>(`/staff-assignments/me?page=${page}&limit=10`)
  const venues = useMemo(() => resource.data?.items.map(item => item.venue) || [], [resource.data])
  const now = useConditionClock(venues)
  return <div className="workspace"><PageHeading title="Your assigned places" description="Help visitors plan their visit with a quick, accurate condition check." action={<Button onClick={resource.reload}>Refresh assignments</Button>} /><Feedback success={notice} />
    <ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title="No places assigned yet.">An administrator can assign places for you to confirm. Only active assignments appear here.</EmptyState> : null}
    <div className="staff-grid">{resource.data?.items.map(item => <article className="form-panel" key={item.id}><h2>{item.venue.name}</h2><p className="muted">{item.venue.address}, {item.venue.city}</p><VenueConditions venue={item.venue} now={now} /><Button variant="contained" onClick={() => setSelected(item.venue)}>Confirm conditions</Button></article>)}</div>
    <PageControls data={resource.data} page={page} onChange={setPage} />
    {selected ? <ConditionEditor venue={selected} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); setNotice('Conditions confirmed. Visitors can now see your latest report.'); resource.reload() }} /> : null}
  </div>
}

function ConditionEditor({ venue, onClose, onSaved }: { venue: Venue; onClose: () => void; onSaved: () => void }) {
  const action = useAction()
  return <Dialog open onClose={action.busy ? undefined : onClose} aria-labelledby="condition-title"><DialogTitle id="condition-title">Confirm conditions · {venue.name}</DialogTitle><DialogContent dividers><p className="muted">Report what you observe now. The confirmation time is recorded when you save and stays current for one hour.</p><form className="stack-form" onSubmit={event => { event.preventDefault(); const values = new FormData(event.currentTarget); void action.run(async () => { await privateApi.patch(`/venues/${venue.id}/conditions`, { noiseLevel: values.get('noiseLevel'), crowdingLevel: values.get('crowdingLevel'), availability: values.get('availability'), notes: String(values.get('notes')).trim() || null }); onSaved() }) }}><Feedback {...action} /><fieldset disabled={action.busy}>
    <SelectField label="Noise level" name="noiseLevel" required defaultValue="" options={[{ value: '', label: 'Choose the noise level' }, { value: 'QUIET', label: 'Quiet' }, { value: 'MODERATE', label: 'Moderate' }, { value: 'LOUD', label: 'Loud' }]} />
    <SelectField label="Crowding" name="crowdingLevel" required defaultValue="" options={[{ value: '', label: 'Choose the crowding level' }, { value: 'LOW', label: 'Low' }, { value: 'MODERATE', label: 'Moderate' }, { value: 'HIGH', label: 'High' }]} />
    <SelectField label="Seat availability" name="availability" required defaultValue="" options={[{ value: '', label: 'Choose the availability' }, { value: 'AVAILABLE', label: 'Available' }, { value: 'LIMITED', label: 'Limited' }, { value: 'FULL', label: 'Full' }]} />
    <TextArea label="Staff note (optional)" name="notes" maxLength={1000} placeholder="Anything visitors should know?" />
    <Button variant="contained" type="submit" disabled={action.busy}>{action.busy ? 'Confirming…' : 'Save confirmation'}</Button>
  </fieldset></form></DialogContent><DialogActions><Button disabled={action.busy} onClick={onClose}>Cancel</Button></DialogActions></Dialog>
}
