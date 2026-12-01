import { useEffect, useMemo, useRef, useState } from 'react'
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
import type { NoiseLevel, Venue } from '../venues/types.ts'
import { VenueConditions } from '../venues/VenueCard.tsx'
import { useConditionClock } from '../venues/useVenues.ts'
import { measureNoise } from './measureNoise.ts'
import type { NoiseReading } from './measureNoise.ts'

const noiseLabels: Record<NoiseLevel, string> = { QUIET: 'Quiet', MODERATE: 'Moderate', LOUD: 'Loud' }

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
  const pending = useRef<AbortController | null>(null)
  const [measuring, setMeasuring] = useState(false)
  const [reading, setReading] = useState<NoiseReading | null>(null)
  const [noiseLevel, setNoiseLevel] = useState('')
  const [measurementError, setMeasurementError] = useState('')

  useEffect(() => () => pending.current?.abort(), [])

  async function sampleNoise() {
    const controller = new AbortController()
    pending.current = controller
    setMeasuring(true)
    setReading(null)
    setMeasurementError('')
    try {
      const result = await measureNoise(controller.signal)
      if (controller.signal.aborted) return
      setReading(result)
      setNoiseLevel(result.suggestedLevel)
    } catch (error) {
      if (controller.signal.aborted) return
      setMeasurementError(error instanceof DOMException
        ? 'Couldn’t access the microphone. Check browser permissions or choose a noise level manually.'
        : error instanceof Error ? error.message : 'Couldn’t measure noise. Choose a noise level manually.')
    } finally {
      if (pending.current === controller && !controller.signal.aborted) {
        pending.current = null
        setMeasuring(false)
      }
    }
  }

  function cancelMeasurement() {
    pending.current?.abort()
    pending.current = null
    setMeasuring(false)
  }

  return <Dialog open onClose={action.busy ? undefined : onClose} aria-labelledby="condition-title"><DialogTitle id="condition-title">Confirm conditions · {venue.name}</DialogTitle><DialogContent dividers><p className="muted">Report what you observe now. The confirmation time is recorded when you save.</p><form className="stack-form" onSubmit={event => {
    event.preventDefault()
    if (measuring || action.busy) return
    const values = new FormData(event.currentTarget)
    void action.run(async () => {
      await privateApi.patch(`/venues/${venue.id}/conditions`, {
        noiseLevel: values.get('noiseLevel'),
        crowdingLevel: values.get('crowdingLevel'),
        availability: values.get('availability'),
        notes: String(values.get('notes')).trim() || null,
        ...(reading ? { noiseSampleDbfs: reading.dbfs } : {}),
      })
      onSaved()
    })
  }}><Feedback {...action} /><fieldset disabled={action.busy}>
    <div className="form-field">
      <div>
        {measuring
          ? <Button type="button" onClick={cancelMeasurement}>Cancel measurement</Button>
          : <Button type="button" variant="outlined" onClick={() => { void sampleNoise() }}>{reading ? 'Measure again' : 'Measure noise'}</Button>}
        {reading ? <Button type="button" onClick={() => { setReading(null); setNoiseLevel('') }}>Discard reading</Button> : null}
      </div>
      <small aria-live="polite">{measuring
        ? 'Allow microphone access to take a four-second sample.'
        : reading
          ? `Suggested: ${noiseLabels[reading.suggestedLevel]} (${reading.dbfs} dBFS). Review or change the level below.`
          : 'Optional. Measures relative loudness for four seconds. Audio stays in this browser.'}</small>
      {measurementError ? <Feedback error={measurementError} /> : null}
    </div>
    <SelectField label="Noise level" name="noiseLevel" required value={noiseLevel} onChange={event => setNoiseLevel(event.target.value)} options={[{ value: '', label: 'Choose the noise level' }, { value: 'QUIET', label: 'Quiet' }, { value: 'MODERATE', label: 'Moderate' }, { value: 'LOUD', label: 'Loud' }]} />
    <SelectField label="Crowding" name="crowdingLevel" required defaultValue="" options={[{ value: '', label: 'Choose the crowding level' }, { value: 'LOW', label: 'Low' }, { value: 'MODERATE', label: 'Moderate' }, { value: 'HIGH', label: 'High' }]} />
    <SelectField label="Seat availability" name="availability" required defaultValue="" options={[{ value: '', label: 'Choose the availability' }, { value: 'AVAILABLE', label: 'Available' }, { value: 'LIMITED', label: 'Limited' }, { value: 'FULL', label: 'Full' }]} />
    <TextArea label="Staff note (optional)" name="notes" maxLength={1000} placeholder="Anything visitors should know?" />
    <Button variant="contained" type="submit" disabled={action.busy || measuring}>{action.busy ? 'Confirming…' : 'Save confirmation'}</Button>
  </fieldset></form></DialogContent><DialogActions><Button disabled={action.busy} onClick={onClose}>Cancel</Button></DialogActions></Dialog>
}
