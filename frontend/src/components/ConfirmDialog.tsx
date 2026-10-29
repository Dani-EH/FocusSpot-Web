import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import type { ReactNode } from 'react'
import { useAction } from '../lib/hooks.ts'
import { Feedback } from './Workspace.tsx'

export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: { title: string; children: ReactNode; confirmLabel: string; onConfirm: () => Promise<void>; onClose: () => void }) {
  const action = useAction()
  return <Dialog open onClose={action.busy ? undefined : onClose} aria-labelledby="confirm-title"><DialogTitle id="confirm-title">{title}</DialogTitle><DialogContent><p>{children}</p><Feedback {...action} /></DialogContent><DialogActions><Button disabled={action.busy} onClick={onClose}>Cancel</Button><Button variant="contained" disabled={action.busy} onClick={() => { void action.run(async () => { await onConfirm(); onClose() }) }}>{action.busy ? 'Please wait…' : confirmLabel}</Button></DialogActions></Dialog>
}
