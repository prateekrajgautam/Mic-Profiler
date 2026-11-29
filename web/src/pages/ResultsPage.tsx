import type { Profile } from '../api/types'
import { FrequencyChart } from '../components/FrequencyChart'
import { Notice } from '../components/Controls'

export function ResultsPage({ profile, onNext }: { profile: Profile | null; onNext: () => void }) {
  if (!profile) return <section><h2>3. Results</h2><Notice>No profile yet. Record or upload a measurement, or use the demo data.</Notice></section>
  const { response, noise, confidence } = profile
  return (
    <section>
      <h2>3. Results: {profile.mic_name}</h2>
      <div className="stats">
        <div><strong>{confidence.score}/100</strong><span>Confidence</span></div>
        <div><strong>{noise.snr_db} dB</strong><span>SNR</span></div>
        <div><strong>{noise.floor_dbfs} dBFS</strong><span>Noise floor</span></div>
        <div><strong>{profile.sensitivity_db} dB</strong><span>Sensitivity</span></div>
      </div>
      {profile.warnings.map((w) => <Notice key={w} kind="warn">{w}</Notice>)}
      <FrequencyChart title="Measured frequency response" series={[{ label: 'Measured response', freq: response.freq_hz, values: response.gain_db }]} />
      <h3>Distortion (THD %) by note</h3>
      <table>
        <thead><tr><th>Frequency (Hz)</th>{profile.distortion.freq_hz.map((f) => <th key={f}>{f}</th>)}</tr></thead>
        <tbody><tr><th>THD %</th>{profile.distortion.thd_percent.map((t, i) => <td key={i}>{t}</td>)}</tr></tbody>
      </table>
      <h3>Confidence factors</h3>
      <ul>{confidence.factors.map((f) => <li key={f}>{f}</li>)}</ul>
      <button className="primary" onClick={onNext}>Design corrective EQ</button>
    </section>
  )
}
