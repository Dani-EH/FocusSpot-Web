import { useState } from 'react'
import Button from '@mui/material/Button'
import { SelectField } from '../../components/FormField.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { EmptyState, Feedback, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import { useAction, useResource } from '../../lib/hooks.ts'
import { allPages, privateApi } from '../../lib/http.ts'
import type { Assignment, ManagedVenue, Page, User } from '../../lib/models.ts'

async function loadChoices(signal: AbortSignal) {
  const [people, venues] = await Promise.all([allPages<User>('/admin/users?role=STAFF', signal), allPages<ManagedVenue>('/venues/manage', signal)])
  return { people, venues: venues.filter(venue => venue.isActive) }
}
export default function AssignmentsPage() {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Assignment | null>(null)
  const resource = useResource<Page<Assignment>>(`/staff-assignments?page=${page}&limit=10`)
  const choices = useResource('/assignment-choices', loadChoices)
  const action = useAction()
  const names = new Map(choices.data?.people.map(person => [person.id, person.name]))
  return <div className="workspace"><PageHeading title="Staff assignments" description="Connect each place with the people who can confirm its conditions." />
    <section className="form-panel assignment-form"><h2>Assign a place</h2><ResourceState {...choices} retry={choices.reload} /><Feedback {...action} />
      {choices.data ? <form className="stack-form" onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const values = new FormData(form); void action.run(async () => { await privateApi.post('/staff-assignments', { staffId: Number(values.get('staffId')), venueId: Number(values.get('venueId')) }); form.reset(); resource.reload() }, 'Staff member assigned.') }}><fieldset disabled={action.busy}><div className="form-grid"><SelectField label="Staff member" name="staffId" required defaultValue="" options={[{ value: '', label: 'Choose a staff member' }, ...choices.data.people.map(person => ({ value: String(person.id), label: `${person.name} · ${person.email}` }))]} /><SelectField label="Place" name="venueId" required defaultValue="" options={[{ value: '', label: 'Choose a visible place' }, ...choices.data.venues.map(venue => ({ value: String(venue.id), label: `${venue.name} · ${venue.city}` }))]} /></div><Button type="submit" variant="contained" disabled={action.busy || !choices.data.people.length || !choices.data.venues.length}>{action.busy ? 'Assigning…' : 'Assign staff'}</Button>{!choices.data.people.length ? <p className="muted">Promote an account to Staff in People & access first.</p> : null}{!choices.data.venues.length ? <p className="muted">Add or reactivate a place before assigning staff.</p> : null}</fieldset></form> : null}
    </section>
    <div className="workspace-toolbar"><h2>Current assignments</h2><Button onClick={() => { resource.reload(); choices.reload() }}>Refresh assignments</Button></div><ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title="No assignments yet.">Choose a staff member and a visible place above.</EmptyState> : null}
    <div className="record-list">{resource.data?.items.map(item => <article className="record-row" key={item.id}><div className="record-main"><h2>{item.venue.name}</h2><p>{names.get(item.staffId) || `Staff account ${item.staffId}`}</p><p className="muted">Assigned {new Date(item.assignedAt).toLocaleString()}{'isActive' in item.venue && !item.venue.isActive ? ' · Hidden place' : ''}</p></div><Button color="error" onClick={() => setSelected(item)}>Revoke assignment</Button></article>)}</div>
    <PageControls data={resource.data} page={page} onChange={setPage} />
    {selected ? <ConfirmDialog title="Revoke this assignment?" confirmLabel="Revoke assignment" onClose={() => setSelected(null)} onConfirm={async () => { await privateApi.delete(`/staff-assignments/${selected.id}`); resource.reload() }}>{names.get(selected.staffId) || 'This staff member'} will no longer be able to confirm conditions for {selected.venue.name}. Previous confirmations are preserved.</ConfirmDialog> : null}
  </div>
}
