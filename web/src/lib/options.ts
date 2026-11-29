// Defaults and choices for every tweakable option (PRD section 8).
import type { EqSettings, MeasurementSettings, RenderSettings, TargetCurveId } from '../api/types'

export const defaultMeasurement: MeasurementSettings = {
  mic_name: '',
  mode: 'acoustic',
  note_set: 'all88',
  include_chords: true,
  include_scales: true,
  timbre: 'additive',
  note_duration_s: 2,
  velocity_layers: 3,
  sweep_and_noise: true,
  sample_rate: 48000,
  distance_cm: 15,
}

export const defaultEq: EqSettings = {
  target: 'flat',
  strength_pct: 100,
  max_boost_db: 6,
  max_cut_db: 12,
  band_count: 10,
  filter_type: 'parametric',
  phase: 'minimum',
  high_pass_hz: 0,
  low_end: 'limit',
  notch_suggestions: true,
}

export const defaultRender: Omit<RenderSettings, 'profile_id'> = {
  strength_pct: 100,
  normalisation: 'lufs',
  target_level: -16,
  true_peak_ceiling_db: -1,
  limiter: 'soft',
}

export const modeLabels: Record<MeasurementSettings['mode'], string> = {
  acoustic: 'A. Acoustic: speaker → room → mic (measures the whole chain)',
  reference: 'B. Reference comparison: same signal with a trusted mic',
  nearfield: 'C. Near-field / loopback: speaker very close, quiet space',
  direct: 'D. Direct instrument: real piano or keyboard (informational)',
}

/** Target curves as [Hz, dB] points, interpolated on a log-frequency axis. */
export const targetCurves: Record<TargetCurveId, { label: string; points: [number, number][] }> = {
  flat: { label: 'Flat', points: [[20, 0], [20000, 0]] },
  broadcast: {
    label: 'Broadcast voice',
    points: [[20, -6], [80, 0], [150, 2], [3000, 1], [8000, 0], [20000, -3]],
  },
  studio: {
    label: 'Studio vocal',
    points: [[20, -3], [100, 0], [4000, 1.5], [12000, 2], [20000, 0]],
  },
  warm: { label: 'Warm', points: [[20, 0], [200, 2], [3000, 0], [10000, -2], [20000, -4]] },
  bright: { label: 'Bright', points: [[20, 0], [2000, 0], [8000, 3], [20000, 4]] },
}
