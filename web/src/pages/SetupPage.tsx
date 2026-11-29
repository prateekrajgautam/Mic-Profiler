import type { MeasurementSettings } from '../api/types'
import { Check, Field, Notice } from '../components/Controls'
import { modeLabels } from '../lib/options'

interface Props {
  value: MeasurementSettings
  onChange: (v: MeasurementSettings) => void
  onNext: () => void
}

export function SetupPage({ value, onChange, onNext }: Props) {
  const set = <K extends keyof MeasurementSettings>(k: K, v: MeasurementSettings[K]) => onChange({ ...value, [k]: v })

  return (
    <section>
      <h2>1. Set up the measurement</h2>
      <div className="grid2">
        <Field label="Microphone name">
          <input value={value.mic_name} placeholder="e.g. Blue Yeti, front-facing" onChange={(e) => set('mic_name', e.target.value)} />
        </Field>
        <Field label="Measurement mode" hint="Acoustic mode measures mic + speaker + room together.">
          <select value={value.mode} onChange={(e) => set('mode', e.target.value as MeasurementSettings['mode'])}>
            {Object.entries(modeLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="Notes">
          <select value={value.note_set} onChange={(e) => set('note_set', e.target.value as MeasurementSettings['note_set'])}>
            <option value="all88">All 88 keys</option>
            <option value="octaves">One note per octave (quick test)</option>
          </select>
        </Field>
        <Field label="Timbre" hint="Additive adds harmonics so the high end can be inferred.">
          <select value={value.timbre} onChange={(e) => set('timbre', e.target.value as MeasurementSettings['timbre'])}>
            <option value="additive">Additive (piano-like)</option>
            <option value="sine">Pure sine</option>
            <option value="sampled">Sampled piano</option>
          </select>
        </Field>
        <Field label={`Note duration: ${value.note_duration_s} s`}>
          <input type="range" min={0.5} max={5} step={0.5} value={value.note_duration_s} onChange={(e) => set('note_duration_s', Number(e.target.value))} />
        </Field>
        <Field label="Velocity layers">
          <select value={value.velocity_layers} onChange={(e) => set('velocity_layers', Number(e.target.value) as 1 | 2 | 3)}>
            <option value={1}>1</option><option value={2}>2</option><option value={3}>3</option>
          </select>
        </Field>
        <Field label="Sample rate">
          <select value={value.sample_rate} onChange={(e) => set('sample_rate', Number(e.target.value) as MeasurementSettings['sample_rate'])}>
            <option value={44100}>44.1 kHz</option><option value={48000}>48 kHz</option><option value={96000}>96 kHz</option>
          </select>
        </Field>
        <Field label="Mic distance from speaker (cm)">
          <input type="number" min={1} max={300} value={value.distance_cm} onChange={(e) => set('distance_cm', Number(e.target.value))} />
        </Field>
      </div>
      <div className="row">
        <Check label="Include chords" checked={value.include_chords} onChange={(v) => set('include_chords', v)} />
        <Check label="Include scales" checked={value.include_scales} onChange={(v) => set('include_scales', v)} />
        <Check label="Sweep + pink noise (recommended for full-range coverage)" checked={value.sweep_and_noise} onChange={(v) => set('sweep_and_noise', v)} />
      </div>
      {value.mode === 'acoustic' && (
        <Notice kind="warn">Acoustic mode includes your speaker and room in the result. Use a quiet room and keep the mic and speaker close for best accuracy.</Notice>
      )}
      <button className="primary" onClick={onNext}>Continue to recording</button>
    </section>
  )
}
