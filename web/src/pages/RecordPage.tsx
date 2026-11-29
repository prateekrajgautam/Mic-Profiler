import { useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { MeasurementSettings } from '../api/types'
import { Notice } from '../components/Controls'
import { Recorder } from '../lib/recorder'
import { encodeWav, peakDbfs } from '../lib/wav'

interface Props {
  settings: MeasurementSettings
  onProfile: (profileId: string) => void
  onSkipToDemo: () => void
}

export function RecordPage({ settings, onProfile, onSkipToDemo }: Props) {
  const rec = useRef(new Recorder())
  const [recording, setRecording] = useState(false)
  const [level, setLevel] = useState(0)
  const [takeInfo, setTakeInfo] = useState<string>('')
  const [blob, setBlob] = useState<{ file: Blob; name: string } | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [message, setMessage] = useState<{ kind: 'info' | 'warn' | 'error'; text: string } | null>(null)

  const session = async () => (await api.createSession(settings)).id
  const [sessionId, setSessionId] = useState('')
  const ensureSession = async () => {
    if (sessionId) return sessionId
    const id = await session()
    setSessionId(id)
    return id
  }

  const fail = (e: unknown) => {
    const text =
      e instanceof ApiError && e.notImplemented
        ? 'The backend does not implement this endpoint yet (Stage 0/1). Use "Explore with demo data" to try the UI.'
        : e instanceof Error ? e.message : String(e)
    setMessage({ kind: e instanceof ApiError && e.notImplemented ? 'warn' : 'error', text })
  }

  const startRecording = async (withSignal: boolean) => {
    setMessage(null)
    try {
      const id = withSignal ? await ensureSession() : ''
      rec.current.onLevel = (p) => setLevel(p)
      const track = await rec.current.start(settings.sample_rate)
      setRecording(true)
      const raw = track.echoCancellation === false && track.noiseSuppression === false && track.autoGainControl === false
      setTakeInfo(`Capture: ${track.sampleRate ?? '?'} Hz, raw processing ${raw ? 'confirmed' : 'NOT confirmed (browser may be altering audio)'}`)
      if (withSignal) {
        const buf = await (await fetch(api.signalUrl(id))).arrayBuffer()
        await rec.current.play(buf)
        await stopRecording()
      }
    } catch (e) {
      setRecording(false)
      fail(e)
    }
  }

  const stopRecording = async () => {
    const r = await rec.current.stop()
    setRecording(false)
    setLevel(0)
    const peak = peakDbfs(r.samples)
    setBlob({ file: encodeWav(r.samples, r.sampleRate), name: 'recording.wav' })
    setTakeInfo((t) => `${t} · ${(r.samples.length / r.sampleRate).toFixed(1)} s · peak ${peak.toFixed(1)} dBFS`)
    if (peak > -1) setMessage({ kind: 'warn', text: 'The recording is close to clipping. Lower the input gain and record again.' })
  }

  const analyse = async (file: Blob, name: string) => {
    setMessage(null)
    setProgress(0)
    try {
      const id = await ensureSession()
      const up = await api.uploadRecording(id, file, name)
      if (up.warnings.length) setMessage({ kind: 'warn', text: up.warnings.join(' ') })
      const { job_id } = await api.analyze(id)
      api.watchJob(job_id, (e) => {
        setProgress(Math.round(e.progress * 100))
        if (e.status === 'done' && e.profile_id) onProfile(e.profile_id)
        if (e.status === 'error') { setProgress(null); setMessage({ kind: 'error', text: e.error ?? 'Analysis failed' }) }
      })
    } catch (e) {
      setProgress(null)
      fail(e)
    }
  }

  return (
    <section>
      <h2>2. Play, record and upload</h2>
      <p>Play the test signal while recording, or download it, record it in another app, and upload the file.</p>

      <div className="row">
        <button className="primary" disabled={recording} onClick={() => startRecording(true)}>Play signal + record</button>
        <button disabled={recording} onClick={() => startRecording(false)}>Record only</button>
        <button disabled={!recording} onClick={stopRecording}>Stop</button>
        <a className="button" href={sessionId ? api.signalUrl(sessionId) : '#'} aria-disabled={!sessionId} download="mic-profiler-test-signal.wav">Download test signal</a>
      </div>

      <div className="meter" aria-label="Input level"><div style={{ width: `${Math.min(100, level * 100)}%` }} /></div>
      {takeInfo && <p className="hint">{takeInfo}</p>}

      <h3>Or upload a recording</h3>
      <input type="file" accept=".wav,.flac,.aif,.aiff,.mp3,.m4a" onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) setBlob({ file: f, name: f.name })
      }} />

      <div className="row">
        <button className="primary" disabled={!blob || progress !== null} onClick={() => blob && analyse(blob.file, blob.name)}>Upload and analyse</button>
        <button onClick={onSkipToDemo}>Explore with demo data</button>
      </div>
      {progress !== null && <progress value={progress} max={100} aria-label="Analysis progress" />}
      {message && <Notice kind={message.kind}>{message.text}</Notice>}
      <p className="hint">Microphone capture requires HTTPS or localhost. MP3/M4A uploads are lossy and reduce accuracy.</p>
    </section>
  )
}
