import type { NoiseLevel } from '../venues/types.ts'

export interface NoiseReading {
  dbfs: number
  suggestedLevel: NoiseLevel
}

const SAMPLE_MS = 4000

export async function measureNoise(signal: AbortSignal): Promise<NoiseReading> {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
    throw new Error('Microphone access requires a supported browser on HTTPS or localhost.')
  }

  const context = new AudioContext()
  let stream: MediaStream | undefined
  let cancelResume: (() => void) | undefined
  try {
    // Resume during the button interaction, before the permission prompt resolves.
    const ready = context.resume()
    void ready.catch(() => {})
    const permission = navigator.mediaDevices.getUserMedia({
      audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false },
    })
    void permission.then(media => {
      if (signal.aborted) media.getTracks().forEach(track => track.stop())
    }, () => {})
    const cancelled = new Promise<never>((_, reject) => {
      cancelResume = () => reject(signal.reason)
      signal.addEventListener('abort', cancelResume, { once: true })
      if (signal.aborted) cancelResume()
    })
    stream = await Promise.race([permission, cancelled])
    await Promise.race([ready, cancelled])
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    context.createMediaStreamSource(stream).connect(analyser)

    const samples = new Float32Array(analyser.fftSize)
    const startedAt = performance.now()
    let power = 0
    let count = 0
    const dbfs = await new Promise<number>((resolve, reject) => {
      const timer = window.setInterval(() => {
        if (!stream?.getAudioTracks().some(track => track.readyState === 'live' && !track.muted)) {
          cleanup()
          reject(new Error('The microphone stopped. Try measuring again or choose a noise level manually.'))
          return
        }
        analyser.getFloatTimeDomainData(samples)
        for (const sample of samples) power += sample * sample
        count += samples.length
        if (performance.now() - startedAt < SAMPLE_MS) return
        cleanup()
        resolve(Math.round(Math.max(-100, Math.min(0, 10 * Math.log10(power / count)))))
      }, 50)
      function cleanup() {
        window.clearInterval(timer)
        signal.removeEventListener('abort', abort)
      }
      function abort() {
        cleanup()
        reject(signal.reason)
      }
      signal.addEventListener('abort', abort, { once: true })
      if (signal.aborted) abort()
    })
    // These thresholds are relative to the digital input, so staff review the result.
    return { dbfs, suggestedLevel: dbfs < -45 ? 'QUIET' : dbfs < -25 ? 'MODERATE' : 'LOUD' }
  } finally {
    if (cancelResume) signal.removeEventListener('abort', cancelResume)
    stream?.getTracks().forEach(track => track.stop())
    if (context.state !== 'closed') void context.close().catch(() => {})
  }
}
