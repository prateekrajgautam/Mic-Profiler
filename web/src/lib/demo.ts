import type { Profile } from '../api/types'

/** Synthetic profile so the UI can be explored before the backend analysis exists. */
export function demoProfile(): Profile {
  const freq: number[] = []
  for (let i = 0; i <= 96; i++) freq.push(Math.round(20 * Math.pow(1000, i / 96)))
  const gain = freq.map((f) => {
    const lf = Math.log10(f)
    const rolloff = -12 / (1 + Math.pow(f / 90, 2)) // low-end roll-off
    const presence = 4.5 * Math.exp(-Math.pow((lf - Math.log10(4500)) / 0.12, 2)) // 4.5 kHz bump
    const proximity = 2 * Math.exp(-Math.pow((lf - Math.log10(150)) / 0.18, 2))
    const air = -5 * Math.max(0, lf - Math.log10(12000)) / 0.22 // HF droop
    return Number((rolloff + presence + proximity + air).toFixed(2))
  })
  return {
    id: 'demo',
    mic_name: 'Demo USB condenser (synthetic)',
    mode: 'acoustic',
    sensitivity_db: -38.5,
    response: { freq_hz: freq, gain_db: gain },
    distortion: { freq_hz: [55, 110, 220, 440, 880, 1760, 3520], thd_percent: [1.4, 0.8, 0.4, 0.25, 0.2, 0.3, 0.6] },
    noise: { floor_dbfs: -68, snr_db: 41 },
    confidence: { score: 72, factors: ['Full 88-note coverage', 'Sweep segment present', 'Speaker response unknown'] },
    warnings: ['Measured chain includes speaker and room', 'Synthetic demo data: not a real measurement'],
  }
}
