import { useCallback, useState } from 'react'
import { ResourceState } from '../../components/Workspace.tsx'
import { SelectField } from '../../components/FormField.tsx'
import { queryGraphQL } from '../../lib/graphql.ts'
import { useResource } from '../../lib/hooks.ts'

type BusyTimesResponse = {
  timeZone: string
  lookbackDays: number
  minimumSamples: number
  isDemo: boolean
  slots: { weekday: number; hour: number; sampleCount: number; crowdedCount: number; crowdedPercent: number | null }[]
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`
}

export default function BusyTimes({ venueId }: { venueId: number }) {
  const [weekday, setWeekday] = useState<number | null>(null)
  const load = useCallback(async (signal: AbortSignal) => {
    const data = await queryGraphQL<{ busyTimes: BusyTimesResponse }>(`
      query VenueBusyTimes($id: Int!) {
        busyTimes(venueId: $id) {
          timeZone lookbackDays minimumSamples isDemo
          slots { weekday hour sampleCount crowdedCount crowdedPercent }
        }
      }
    `, { id: venueId }, signal)
    return data.busyTimes
  }, [venueId])
  const { data, loading, error, reload } = useResource(`busy-times:${venueId}`, load)
  const selectedDay = weekday ?? data?.slots.find(slot => slot.crowdedPercent !== null)?.weekday ?? data?.slots[0]?.weekday ?? 1
  const slots = data?.slots.filter(slot => slot.weekday === selectedDay) ?? []

  return <section className="busy-times" aria-label="Typical busy times">
    <h3>Typical busy times</h3>
    <ResourceState loading={loading} error={error} retry={reload} />
    {data ? <>
      {data.isDemo ? <p className="busy-times-demo"><strong>Demo data.</strong> These reports are simulated.</p> : null}
      <p className="detail-help">Past {data.lookbackDays / 7} weeks · {data.timeZone.split('/').at(-1)} time. Percentages show how often staff reported high crowding.</p>
      {data.slots.length ? <>
        <SelectField label="Day of week" value={selectedDay} onChange={event => setWeekday(Number(event.target.value))}
          options={days.map((label, index) => ({ value: String(index + 1), label }))} />
        {slots.length ? <ul className="busy-times-list">
          {slots.map(slot => <li key={slot.hour}>
            <strong>{hourLabel(slot.hour)}</strong>
            {slot.crowdedPercent === null ? <span>Not enough data · {slot.sampleCount} of {data.minimumSamples} reports needed</span> : <div>
              <span>{slot.crowdedPercent}% · {slot.crowdedCount} of {slot.sampleCount} reports</span>
              <meter value={slot.crowdedPercent} min={0} max={100} aria-label={`High crowding at ${hourLabel(slot.hour)}`} />
            </div>}
          </li>)}
        </ul> : <p className="detail-help">Not enough data for {days[selectedDay - 1]}.</p>}
      </> : <p className="detail-help">Not enough data yet. Busy times will appear as staff confirm conditions on different weeks.</p>}
    </> : null}
  </section>
}
