// Mirrors backend profile.json / API schemas (snake_case on purpose).
// Replace with types generated from /openapi.json once the backend routers exist.

export type MeasurementMode = 'acoustic' | 'reference' | 'nearfield' | 'direct'
export type Timbre = 'sine' | 'additive' | 'sampled'

export interface MeasurementSettings {
  mic_name: string
  mode: MeasurementMode
  note_set: 'all88' | 'octaves'
  include_chords: boolean
  include_scales: boolean
  timbre: Timbre
  note_duration_s: number
  velocity_layers: 1 | 2 | 3
  sweep_and_noise: boolean
  sample_rate: 44100 | 48000 | 96000
  distance_cm: number
}

export interface Profile {
  id: string
  mic_name: string
  mode: MeasurementMode
  sensitivity_db: number
  response: { freq_hz: number[]; gain_db: number[] }
  distortion: { freq_hz: number[]; thd_percent: number[] }
  noise: { floor_dbfs: number; snr_db: number }
  confidence: { score: number; factors: string[] }
  warnings: string[]
}

export type TargetCurveId = 'flat' | 'broadcast' | 'studio' | 'warm' | 'bright'
export type FilterType = 'parametric' | 'graphic' | 'fir' | 'hybrid'
export type LowEndPolicy = 'correct' | 'ignore' | 'limit'

export interface EqSettings {
  target: TargetCurveId
  strength_pct: number
  max_boost_db: number
  max_cut_db: number
  band_count: number
  filter_type: FilterType
  phase: 'minimum' | 'linear'
  high_pass_hz: number // 0 = off
  low_end: LowEndPolicy
  notch_suggestions: boolean
}

export type ExportFormat = 'apo' | 'audacity' | 'csv' | 'fir' | 'rew' | 'graphic31' | 'pdf'

export interface RenderSettings {
  profile_id: string
  strength_pct: number
  normalisation: 'none' | 'peak' | 'rms' | 'lufs'
  target_level: number // dBFS for peak/rms, LUFS for lufs
  true_peak_ceiling_db: number
  limiter: 'off' | 'soft' | 'hard'
}
