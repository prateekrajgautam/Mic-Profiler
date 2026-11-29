import { useMemo } from 'react'
import { api } from '../api/client'
import type { EqSettings, ExportFormat, Profile } from '../api/types'
import { Check, Field, Notice, Slider } from '../components/Controls'
import { FrequencyChart } from '../components/FrequencyChart'
import { previewCorrection, rmsError, targetAt } from '../lib/eqPreview'
import { defaultEq, targetCurves } from '../lib/options'

const formats: { id: ExportFormat; label: string }[] = [
  { id: 'apo', label: 'Equalizer APO / Peace (.txt)' },
  { id: 'audacity', label: 'Audacity' },
  { id: 'csv', label: 'CSV / JSON' },
  { id: 'fir', label: 'FIR impulse response (.wav)' },
  { id: 'rew', label: 'REW filter list' },
  { id: 'graphic31', label: '31-band graphic EQ' },
  { id: 'pdf', label: 'PDF report' },
]

interface Props {
  profile: Profile | null
  eq: EqSettings
  onChange: (e: EqSettings) => void
}

export function TweakPage({ profile, eq, onChange }: Props) {
  const set = <K extends keyof EqSettings>(k: K, v: EqSettings[K]) => onChange({ ...eq, [k]: v })

  const view = useMemo(() => {
    if (!profile) return null
    const { freq_hz, gain_db } = profile.response
    const correction = previewCorrection(freq_hz, gain_db, eq)
    return {
      freq: freq_hz,
      correction,
      corrected: gain_db.map((g, i) => g + correction[i]),
      target: freq_hz.map((f) => targetAt(eq, f)),
      rms: rmsError(freq_hz, gain_db, correction, eq),
    }
  }, [profile, eq])

  if (!profile || !view) return <section><h2>4. Tweak EQ and export</h2><Notice>Create or load a profile first.</Notice></section>

  return (
    <section>
      <h2>4. Tweak corrective EQ and export</h2>
      <FrequencyChart
        title="Before and after correction"
        series={[
          { label: 'Measured', freq: view.freq, values: profile.response.gain_db, className: 's1' },
          { label: 'Correction', freq: view.freq, values: view.correction, className: 's2', dash: '6 4' },
          { label: 'Corrected', freq: view.freq, values: view.corrected, className: 's3' },
          { label: 'Target', freq: view.freq, values: view.target, className: 's4', dash: '2 3' },
        ]}
      />
      <p className="hint">Residual error (100 Hz–10 kHz): <strong>{view.rms.toFixed(2)} dB RMS</strong>. This is a client-side preview; the server designs the final filters.</p>

      <div className="grid2">
        <Field label="Target curve">
          <select value={eq.target} onChange={(e) => set('target', e.target.value as EqSettings['target'])}>
            {Object.entries(targetCurves).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Filter type">
          <select value={eq.filter_type} onChange={(e) => set('filter_type', e.target.value as EqSettings['filter_type'])}>
            <option value="parametric">Parametric</option><option value="graphic">Graphic</option>
            <option value="fir">FIR</option><option value="hybrid">Hybrid</option>
          </select>
        </Field>
        <Slider label="Correction strength" value={eq.strength_pct} min={0} max={100} unit=" %" onChange={(v) => set('strength_pct', v)} />
        <Slider label="Max boost" value={eq.max_boost_db} min={0} max={12} unit=" dB" onChange={(v) => set('max_boost_db', v)} />
        <Slider label="Max cut" value={eq.max_cut_db} min={0} max={24} unit=" dB" onChange={(v) => set('max_cut_db', v)} />
        <Slider label="Bands" value={eq.band_count} min={3} max={31} onChange={(v) => set('band_count', v)} />
        <Field label="Phase">
          <select value={eq.phase} onChange={(e) => set('phase', e.target.value as EqSettings['phase'])}>
            <option value="minimum">Minimum phase</option><option value="linear">Linear phase (pre-ringing)</option>
          </select>
        </Field>
        <Field label="High-pass filter">
          <select value={eq.high_pass_hz} onChange={(e) => set('high_pass_hz', Number(e.target.value))}>
            <option value={0}>Off</option><option value={40}>40 Hz</option><option value={80}>80 Hz</option><option value={120}>120 Hz</option><option value={200}>200 Hz</option>
          </select>
        </Field>
        <Field label="Low-end handling (below 150 Hz)" hint="Room modes can mislead the low end.">
          <select value={eq.low_end} onChange={(e) => set('low_end', e.target.value as EqSettings['low_end'])}>
            <option value="limit">Limit (±3 dB)</option><option value="correct">Correct fully</option><option value="ignore">Ignore</option>
          </select>
        </Field>
      </div>
      <div className="row">
        <Check label="Suggest notch filters for resonances" checked={eq.notch_suggestions} onChange={(v) => set('notch_suggestions', v)} />
        <button onClick={() => onChange(defaultEq)}>Reset to defaults</button>
      </div>

      <h3>Export</h3>
      <div className="row">
        {formats.map((f) => (
          <a key={f.id} className="button" href={profile.id === 'demo' ? undefined : api.exportUrl(profile.id, f.id)} aria-disabled={profile.id === 'demo'}>{f.label}</a>
        ))}
      </div>
      {profile.id === 'demo' && <Notice>Exports are disabled for the synthetic demo profile.</Notice>}
    </section>
  )
}
