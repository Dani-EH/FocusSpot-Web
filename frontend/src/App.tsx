import { useState } from 'react'
import axios from 'axios'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

interface HealthResponse {
  status: 'ok'
  application: string
}

export default function App() {
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<'success' | 'error' | null>(null)

  async function checkConnection() {
    setChecking(true)
    setResult(null)
    try {
      const response = await axios.get<HealthResponse>(
        `${import.meta.env.VITE_API_URL || ''}/api/health`,
        { timeout: 5000 },
      )
      setResult(response.data.status === 'ok' ? 'success' : 'error')
    } catch {
      setResult('error')
    } finally {
      setChecking(false)
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Stack spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h3" component="h1">FocusSpot</Typography>
        <Typography color="text.secondary">
          Your project is ready. Start building FocusSpot here.
        </Typography>
        <Button variant="contained" onClick={checkConnection} disabled={checking}>
          {checking ? 'Checking…' : 'Check API connection'}
        </Button>
        <div role="status" aria-live="polite">
          {result ? (
            <Alert severity={result}>
              {result === 'success'
                ? 'Connected to the FocusSpot API.'
                : 'Cannot reach the API. Start the backend and try again.'}
            </Alert>
          ) : null}
        </div>
      </Stack>
    </Container>
  )
}
