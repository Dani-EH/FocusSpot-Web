import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { errorMessage, getAccessToken, privateApi } from './http.ts'

const subscribeRoute = (callback: () => void) => { window.addEventListener('hashchange', callback); return () => window.removeEventListener('hashchange', callback) }
export function useRoute() { return useSyncExternalStore(subscribeRoute, () => window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : '/explore') }
export function navigate(path: string) { window.location.hash = path; window.scrollTo(0, 0) }

export function useResource<T>(path: string | null, loader?: (signal: AbortSignal) => Promise<T>) {
  const [version, setVersion] = useState(0)
  const key = `${getAccessToken()}:${path}:${version}`
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    async function load() {
      try {
        const data = loader ? await loader(controller.signal) : (await privateApi.get<T>(path!, { signal: controller.signal })).data
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, error: errorMessage(error) })
      }
    }
    void load()
    return () => controller.abort()
  }, [path, key, loader])
  return { data: result?.key === key ? result.data : undefined, error: result?.key === key ? result.error : undefined, loading: Boolean(path) && result?.key !== key, reload: () => setVersion(v => v + 1) }
}

export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const lock = useRef(false)
  async function run(task: () => Promise<void>, message = '') {
    if (lock.current) return false
    lock.current = true
    setBusy(true); setError(''); setSuccess('')
    try { await task(); setSuccess(message); return true }
    catch (error) { setError(errorMessage(error)); return false }
    finally { lock.current = false; setBusy(false) }
  }
  return { busy, error, success, run }
}
