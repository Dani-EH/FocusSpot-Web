import { useCallback, useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { EmptyState, Feedback, PageControls, PageHeading, ResourceState } from '../../components/Workspace.tsx'
import { SelectField, TextArea } from '../../components/FormField.tsx'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import PlaceForm from '../../components/PlaceForm.tsx'
import { useAction, useResource } from '../../lib/hooks.ts'
import { privateApi } from '../../lib/http.ts'
import type { Page, Suggestion, SuggestionStatus } from '../../lib/models.ts'
import { venueTypeLabels } from '../venues/types.ts'
import { getMySuggestion, listMySuggestions, submitSuggestion, updateMySuggestion, withdrawMySuggestion } from './api.ts'

const statuses = [{ value: '', label: 'All statuses' }, { value: 'PENDING', label: 'Pending review' }, { value: 'APPROVED', label: 'Approved' }, { value: 'REJECTED', label: 'Rejected' }]
export default function SuggestionsPage({ manage = false }: { manage?: boolean }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [editor, setEditor] = useState<Suggestion | 'new' | null>(null)
  const [withdraw, setWithdraw] = useState<Suggestion | null>(null)
  const [detail, setDetail] = useState<Suggestion | null>(null)
  const [notice, setNotice] = useState('')
  const loadMine = useCallback((signal: AbortSignal) => listMySuggestions(page, status, signal), [page, status])
  const resource = useResource<Page<Suggestion>>(
    manage ? `/suggestions/manage?page=${page}&limit=10${status ? `&status=${status}` : ''}` : `my-suggestions:${page}:${status}`,
    manage ? undefined : loadMine,
  )
  return <div className="workspace"><PageHeading title={manage ? 'Review suggestions' : 'Your suggestions'} description={manage ? 'Help useful new places find their way onto FocusSpot.' : 'Know a good study spot? Share it with us and follow its review.'} action={!manage ? <Button variant="contained" onClick={() => setEditor('new')}>Suggest a place</Button> : undefined} />
    <Feedback success={notice} />
    <div className="workspace-toolbar"><SelectField label="Suggestion status" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }} options={statuses} /><Button onClick={resource.reload}>Refresh list</Button></div>
    <ResourceState {...resource} retry={resource.reload} />
    {resource.data?.items.length === 0 ? <EmptyState title={manage ? 'Nothing to review here.' : 'No suggestions here yet.'}>{status ? 'Try another status to see more suggestions.' : manage ? 'New venue suggestions will appear here for review.' : 'Suggest a café, library or coworking space you think others would enjoy.'}</EmptyState> : null}
    <div className="record-list">{resource.data?.items.map(item => <article className="record-row" key={item.id}>
      <div className="record-main"><div className="record-title"><h2>{item.name}</h2><span className={`status-tag status-${item.status.toLowerCase()}`}>{item.status === 'PENDING' ? 'Pending review' : item.status === 'APPROVED' ? 'Approved' : 'Rejected'}</span></div><p>{venueTypeLabels[item.type]} · {item.city}</p><p className="muted">Submitted {new Date(item.createdAt).toLocaleDateString()}</p>{item.reviewNote ? <p className="review-note"><strong>Review note:</strong> {item.reviewNote}</p> : null}</div>
      <div className="row-actions"><Button onClick={() => setDetail(item)}>{manage && item.status === 'PENDING' ? 'Review suggestion' : 'View suggestion'}</Button>{!manage && item.status === 'PENDING' ? <><Button onClick={() => setEditor(item)}>Edit</Button><Button color="error" onClick={() => setWithdraw(item)}>Withdraw</Button></> : null}</div>
    </article>)}</div>
    <PageControls data={resource.data} page={page} onChange={setPage} />
    {editor ? <Dialog open onClose={() => setEditor(null)} aria-labelledby="suggestion-editor-title"><DialogTitle id="suggestion-editor-title">{editor === 'new' ? 'Suggest a place' : 'Edit your suggestion'}</DialogTitle><DialogContent dividers><p className="muted">Our admins review suggestions before adding them to Explore.</p><PlaceForm initial={editor === 'new' ? undefined : editor} submitLabel={editor === 'new' ? 'Submit suggestion' : 'Save suggestion'} onSave={async value => { if (editor === 'new') await submitSuggestion(value); else await updateMySuggestion(editor.id, value); setEditor(null); setNotice(editor === 'new' ? 'Suggestion submitted for review.' : 'Suggestion updated.'); resource.reload() }} /></DialogContent><DialogActions><Button onClick={() => setEditor(null)}>Cancel</Button></DialogActions></Dialog> : null}
    {withdraw ? <ConfirmDialog title="Withdraw this suggestion?" confirmLabel="Withdraw suggestion" onClose={() => setWithdraw(null)} onConfirm={async () => { await withdrawMySuggestion(withdraw.id); setNotice('Suggestion withdrawn.'); resource.reload() }}>{withdraw.name} will be removed from your pending suggestions.</ConfirmDialog> : null}
    {detail && manage ? <SuggestionDetails suggestion={detail} manage onClose={() => setDetail(null)} onReviewed={() => { setDetail(null); setNotice('Review saved.'); resource.reload() }} /> : null}
    {detail && !manage ? <MySuggestionDetails id={detail.id} onClose={() => setDetail(null)} /> : null}
  </div>
}

function MySuggestionDetails({ id, onClose }: { id: number; onClose: () => void }) {
  const load = useCallback((signal: AbortSignal) => getMySuggestion(id, signal), [id])
  const resource = useResource(`my-suggestion:${id}`, load)
  if (resource.data) return <SuggestionDetails suggestion={resource.data} onClose={onClose} />
  return <Dialog open onClose={onClose} aria-labelledby="suggestion-title">
    <DialogTitle id="suggestion-title">Suggestion details</DialogTitle>
    <DialogContent dividers><ResourceState {...resource} retry={resource.reload} /></DialogContent>
    <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
  </Dialog>
}

function SuggestionDetails({ suggestion: item, manage = false, onClose, onReviewed }: { suggestion: Suggestion; manage?: boolean; onClose: () => void; onReviewed?: () => void }) {
  const action = useAction()
  const [note, setNote] = useState('')
  const [decision, setDecision] = useState<Exclude<SuggestionStatus, 'PENDING'> | ''>('')
  return <Dialog open onClose={action.busy ? undefined : onClose} aria-labelledby="suggestion-title"><DialogTitle id="suggestion-title">{item.name}</DialogTitle><DialogContent dividers><div className="suggestion-detail">
    <span className={`status-tag status-${item.status.toLowerCase()}`}>{item.status}</span>
    <dl className="details-list"><div><dt>Type</dt><dd>{venueTypeLabels[item.type]}</dd></div><div><dt>Address</dt><dd>{item.address}, {item.city}</dd></div><div><dt>Wi-Fi</dt><dd>{item.hasWifi ? 'Available' : 'Not listed'}</dd></div><div><dt>Power outlets</dt><dd>{item.hasPowerOutlets ? 'Available' : 'Not listed'}</dd></div></dl>
    {item.description ? <p className="preserve-text">{item.description}</p> : null}
    {item.imageUrl && /^https?:\/\//i.test(item.imageUrl) ? <a href={item.imageUrl} target="_blank" rel="noreferrer">Open submitted photo</a> : null}
    {item.reviewNote ? <div className="staff-note"><strong>Review note</strong><p>{item.reviewNote}</p></div> : null}
    {item.reviewedAt ? <p className="muted">Reviewed {new Date(item.reviewedAt).toLocaleString()}</p> : null}
    {manage && item.status === 'PENDING' ? <form className="stack-form" onSubmit={event => { event.preventDefault(); if (!decision) return; void action.run(async () => { await privateApi.patch(`/suggestions/${item.id}/review`, { status: decision, reviewNote: note.trim() || null }); onReviewed?.() }) }}><h3>Review this place</h3><Feedback {...action} /><fieldset disabled={action.busy}><TextArea label="Review note (optional)" value={note} onChange={event => setNote(event.target.value)} maxLength={1000} /><SelectField label="Decision" required value={decision} onChange={event => setDecision(event.target.value as typeof decision)} options={[{ value: '', label: 'Choose a decision' }, { value: 'APPROVED', label: 'Approve and add place' }, { value: 'REJECTED', label: 'Reject suggestion' }]} />{decision ? <p className="muted">{decision === 'APPROVED' ? 'Approval adds a visible place with unverified conditions. This review cannot be undone.' : 'Rejection closes this suggestion. This review cannot be undone.'}</p> : null}<Button type="submit" variant="contained" disabled={action.busy || !decision}>{action.busy ? 'Saving…' : 'Confirm review'}</Button></fieldset></form> : null}
  </div></DialogContent><DialogActions><Button disabled={action.busy} onClick={onClose}>Close</Button></DialogActions></Dialog>
}
