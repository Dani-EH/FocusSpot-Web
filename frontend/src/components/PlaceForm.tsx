import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import { Field, SelectField, TextArea } from './FormField.tsx'
import { Feedback } from './Workspace.tsx'
import { useAction } from '../lib/hooks.ts'
import type { PlaceInput } from '../lib/models.ts'
import type { VenueType } from '../features/venues/types.ts'
import { venueTypeLabels } from '../features/venues/types.ts'

export default function PlaceForm({ initial, submitLabel, onSave, admin = false, isActive = true }: { initial?: PlaceInput; submitLabel: string; onSave: (value: PlaceInput & { isActive?: boolean }) => Promise<void>; admin?: boolean; isActive?: boolean }) {
  const action = useAction()
  const [type, setType] = useState<VenueType>(initial?.type || 'CAFE')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    await action.run(async () => { await onSave({
      name: String(values.get('name')).trim(), type, address: String(values.get('address')).trim(), city: String(values.get('city')).trim(),
      description: String(values.get('description')).trim() || null, imageUrl: String(values.get('imageUrl')).trim() || null,
      hasWifi: values.has('hasWifi'), hasPowerOutlets: values.has('hasPowerOutlets'), ...(admin ? { isActive: values.has('isActive') } : {}),
    }) })
  }
  return <form className="stack-form" onSubmit={submit}><Feedback {...action} /><fieldset disabled={action.busy}>
    <div className="form-grid"><Field label="Place name" name="name" defaultValue={initial?.name || ''} required maxLength={150} /><SelectField label="Place type" value={type} onChange={event => setType(event.target.value as VenueType)} options={Object.entries(venueTypeLabels).map(([value, label]) => ({ value, label }))} /></div>
    <Field label="Street address" name="address" defaultValue={initial?.address || ''} required maxLength={255} />
    <Field label="City" name="city" defaultValue={initial?.city || ''} required maxLength={100} />
    <TextArea label="Description (optional)" name="description" defaultValue={initial?.description || ''} maxLength={5000} />
    <Field label="Photo URL (optional)" name="imageUrl" type="url" pattern="https?://.+" defaultValue={initial?.imageUrl || ''} maxLength={2048} hint="A full http:// or https:// image address." />
    <div className="check-row"><label><input type="checkbox" name="hasWifi" defaultChecked={initial?.hasWifi || false} /> Wi-Fi available</label><label><input type="checkbox" name="hasPowerOutlets" defaultChecked={initial?.hasPowerOutlets || false} /> Power outlets available</label></div>
    {admin ? <label className="check-label"><input type="checkbox" name="isActive" defaultChecked={isActive} /> Visible to guests and users</label> : null}
    <Button type="submit" variant="contained" disabled={action.busy}>{action.busy ? 'Saving…' : submitLabel}</Button>
  </fieldset></form>
}
