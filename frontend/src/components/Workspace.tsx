import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Pagination from '@mui/material/Pagination'
import type { Page } from '../lib/models.ts'

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="workspace-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}
export function Feedback({ error, success }: { error?: string; success?: string }) {
  return <>{error ? <Alert severity="error" role="alert">{error}</Alert> : null}{success ? <Alert severity="success" role="status">{success}</Alert> : null}</>
}
export function ResourceState({ loading, error, retry }: { loading: boolean; error?: string; retry: () => void }) {
  return <>{loading ? <div className="resource-loading" role="status"><CircularProgress size={24} /><span>Loading…</span></div> : null}{error ? <Alert severity="error" action={<Button color="inherit" onClick={retry}>Try again</Button>}>{error}</Alert> : null}</>
}
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><h2>{title}</h2><p>{children}</p>{action}</div>
}
export function PageControls({ data, page, onChange }: { data?: Page<unknown>; page: number; onChange: (page: number) => void }) {
  if (!data) return null
  return <div className="list-footer"><span>{data.total} {data.total === 1 ? 'item' : 'items'}</span>{data.total > data.limit ? <Pagination page={page} count={Math.ceil(data.total / data.limit)} onChange={(_event, value) => onChange(value)} color="primary" shape="rounded" /> : null}{page > 1 && data.items.length === 0 ? <Button onClick={() => onChange(1)}>Back to first page</Button> : null}</div>
}
