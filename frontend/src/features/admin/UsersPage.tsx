import { useState } from 'react'
import Button from '@mui/material/Button'
import { SelectField } from '../../components/FormField.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { EmptyState, Feedback, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import { useResource } from '../../lib/hooks.ts'
import { privateApi } from '../../lib/http.ts'
import type { Page, Role, User } from '../../lib/models.ts'
import { useAuth } from '../auth/AuthContext.ts'

const roles = [{ value: 'USER', label: 'User' }, { value: 'STAFF', label: 'Staff' }, { value: 'ADMIN', label: 'Administrator' }]
export default function UsersPage() {
  const { user, refresh } = useAuth()
  const [page, setPage] = useState(1)
  const [role, setRole] = useState('')
  const [change, setChange] = useState<{ user: User; role: Role } | null>(null)
  const [notice, setNotice] = useState('')
  const resource = useResource<Page<User>>(`/admin/users?page=${page}&limit=10${role ? `&role=${role}` : ''}`)
  return <div className="workspace"><PageHeading title="People & access" description="Grant staff and administrator access to the right people." /><Feedback success={notice} /><div className="workspace-toolbar"><SelectField label="Filter by role" value={role} options={[{ value: '', label: 'All roles' }, ...roles]} onChange={event => { setRole(event.target.value); setPage(1) }} /><Button onClick={resource.reload}>Refresh people</Button></div><ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title="No accounts found.">Try another role filter.</EmptyState> : null}
    <div className="record-list">{resource.data?.items.map(person => <UserRow key={`${person.id}:${person.role}`} person={person} own={person.id === user?.id} onChange={nextRole => setChange({ user: person, role: nextRole })} />)}</div>
    <PageControls data={resource.data} page={page} onChange={setPage} />
    {change ? <ConfirmDialog title={`Change access for ${change.user.name}?`} confirmLabel="Confirm role change" onClose={() => setChange(null)} onConfirm={async () => { await privateApi.patch(`/admin/users/${change.user.id}/role`, { role: change.role }); setNotice('Account access updated.'); resource.reload(); if (change.user.id === user?.id) await refresh() }}>Their role will change from {roles.find(role => role.value === change.user.role)?.label} to {roles.find(role => role.value === change.role)?.label}. {change.user.role === 'STAFF' && change.role !== 'STAFF' ? 'Their venue assignments will be removed. ' : ''}{change.user.id === user?.id ? 'You are changing your own access. ' : ''}The last administrator cannot be demoted.</ConfirmDialog> : null}
  </div>
}

function UserRow({ person, own, onChange }: { person: User; own: boolean; onChange: (role: Role) => void }) {
  const [role, setRole] = useState(person.role)
  return <article className="record-row"><div className="record-main"><h2>{person.name}{own ? ' (you)' : ''}</h2><p>{person.email}</p>{person.phone ? <p className="muted">{person.phone}</p> : null}<span className="status-tag">{roles.find(role => role.value === person.role)?.label}</span></div><div className="role-editor"><SelectField label={`Role for ${person.name}`} value={role} options={roles} onChange={event => setRole(event.target.value as Role)} /><Button variant="outlined" disabled={role === person.role} onClick={() => onChange(role)}>Change role</Button></div></article>
}
