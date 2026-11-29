import { describe, expect, it } from 'vitest'
import { interpLog, previewCorrection, rmsError } from './eqPreview'
import { defaultEq } from './options'

const freq = [100, 1000, 3000, 10000]

describe('previewCorrection', () => {
  it('inverts the measured response toward a flat target', () => {
    const gain = [0, 0, 3, 0]
    const c = previewCorrection(freq, gain, { ...defaultEq, low_end: 'correct' })
    expect(c[2]).toBeCloseTo(-3)
    expect(c[1]).toBeCloseTo(0)
  })

  it('respects boost and cut limits', () => {
    const gain = [-20, 0, 20, 0]
    const c = previewCorrection(freq, gain, { ...defaultEq, low_end: 'correct', max_boost_db: 4, max_cut_db: 8 })
    expect(c[0]).toBe(4)
    expect(c[2]).toBe(-8)
  })

  it('scales with strength and ignores the low end when asked', () => {
    const gain = [-6, 0, 4, 0]
    const half = previewCorrection(freq, gain, { ...defaultEq, strength_pct: 50, low_end: 'ignore' })
    expect(half[2]).toBeCloseTo(-2)
    expect(half[0]).toBe(0)
  })

  it('reduces residual error versus no correction', () => {
    const gain = [0, 0, 3, -2]
    const none = gain.map(() => 0)
    const c = previewCorrection(freq, gain, { ...defaultEq, low_end: 'correct' })
    expect(rmsError(freq, gain, c, defaultEq)).toBeLessThan(rmsError(freq, gain, none, defaultEq))
  })
})

describe('interpLog', () => {
  it('interpolates on a log axis and clamps ends', () => {
    const pts: [number, number][] = [[100, 0], [10000, 10]]
    expect(interpLog(pts, 1000)).toBeCloseTo(5)
    expect(interpLog(pts, 20)).toBe(0)
    expect(interpLog(pts, 20000)).toBe(10)
  })
})
