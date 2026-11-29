import { useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Profile, RenderSettings } from '../api/types'
import { Field, Notice, Slider } from '../components/Controls'
import { defaultRender } from '../lib/options'

export function CorrectPage({ profile }: { profile: Profile | null }) {
  const [file, setFile] = useState<File | null>(null)
  const [s, setS] = useState(defaultRender)
  const [downloadId, setDownloadId] = useState('')
  const [msg, setMsg] = useState<{ kind: 'info' | 'warn' | 'error'; text: string } | null>(null)

  if (!profile) return <section><h2>5. Correct a recording</h2><Notice>Load a profile first.</Notice></section>

  const run = async () => {
    if (!file) return
    setMsg(null)
    try {
      const payload: RenderSettings = { ...s, profile_id: profile.id }
      const r = await api.render(file, payload)
      setDownloadId(r.id)
    } catch (e) {
      const nyi = e instanceof ApiError && e.notImplemented
      setMsg({ kind: nyi ? 'warn' : 'error', text: nyi ? 'The render endpoint is not implemented in the backend yet.' : String(e) })
    }
  }

  const unit = s.normalisation === 'lufs' ? 'LUFS' : 'dBFS'
  return (
    <section>
      <h2>5. Correct a recording with “{profile.mic_name}”</h2>
      <input type="file" accept=".wav,.flac,.aif,.aiff,.mp3,.m4a" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <div className="grid2">
        <Slider label="Correction strength" value={s.strength_pct} min={0} max={100} unit=" %" onChange={(v) => setS({ ...s, strength_pct: v })} />
        <Field label="Normalisation">
          <select value={s.normalisation} onChange={(e) => setS({ ...s, normalisation: e.target.value as RenderSettings['normalisation'] })}>
            <option value="lufs">LUFS (integrated)</option><option value="peak">Peak</option><option value="rms">RMS</option><option value="none">None</option>
          </select>
        </Field>
        {s.normalisation !== 'none' && (
          <Slider label={`Target level (${unit})`} value={s.target_level} min={-30} max={0} onChange={(v) => setS({ ...s, target_level: v })} />
        )}
        <Slider label="True-peak ceiling" value={s.true_peak_ceiling_db} min={-3} max={-0.1} step={0.1} unit=" dBTP" onChange={(v) => setS({ ...s, true_peak_ceiling_db: v })} />
        <Field label="Limiter">
          <select value={s.limiter} onChange={(e) => setS({ ...s, limiter: e.target.value as RenderSettings['limiter'] })}>
            <option value="soft">Soft</option><option value="hard">Hard</option><option value="off">Off</option>
          </select>
        </Field>
      </div>
      <p className="hint">The profile corrects the microphone chain, not the room of the new recording.</p>
      <div className="row">
        <button className="primary" disabled={!file} onClick={run}>Correct and normalise</button>
        {downloadId && <a className="button" href={api.renderDownloadUrl(downloadId)} download>Download corrected audio</a>}
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </section>
  )
}
