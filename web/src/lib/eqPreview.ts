import type { EqSettings } from '../api/types'
import { targetCurves } from './options'

/** Interpolate [Hz, dB] points on a log-frequency axis (clamped at the ends). */
export function interpLog(points: [number, number][], hz: number): number {
  if (hz <= points[0][0]) return points[0][1]
  const last = points[points.length - 1]
  if (hz >= last[0]) return last[1]
  for (let i = 1; i < points.length; i++) {
    const [f1, g1] = points[i]
    if (hz <= f1) {
      const [f0, g0] = points[i - 1]
      const t = (Math.log(hz) - Math.log(f0)) / (Math.log(f1) - Math.log(f0))
      return g0 + t * (g1 - g0)
    }
  }
  return last[1]
}

export function targetAt(settings: EqSettings, hz: number): number {
  return interpLog(targetCurves[settings.target].points, hz)
}

const ROOM_MODE_LIMIT_HZ = 150

/**
 * Client-side PREVIEW of the correction curve so sliders feel instant.
 * The authoritative design (biquad/FIR fitting, SNR tapering, pre-gain) comes from
 * POST /api/profiles/{id}/eq.
 */
export function previewCorrection(freqHz: number[], gainDb: number[], s: EqSettings): number[] {
  return freqHz.map((f, i) => {
    let d = ((targetAt(s, f) - gainDb[i]) * s.strength_pct) / 100
    if (f < ROOM_MODE_LIMIT_HZ) {
      if (s.low_end === 'ignore') d = 0
      else if (s.low_end === 'limit') d = Math.max(-3, Math.min(3, d))
    }
    if (s.high_pass_hz > 0 && f < s.high_pass_hz) d = Math.min(d, 0)
    return Math.max(-s.max_cut_db, Math.min(s.max_boost_db, d))
  })
}

export function rmsError(freqHz: number[], gainDb: number[], correctionDb: number[], s: EqSettings, loHz = 100, hiHz = 10000): number {
  let sum = 0
  let n = 0
  freqHz.forEach((f, i) => {
    if (f < loHz || f > hiHz) return
    const residual = targetAt(s, f) - (gainDb[i] + correctionDb[i])
    sum += residual * residual
    n++
  })
  return n ? Math.sqrt(sum / n) : 0
}
