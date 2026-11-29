import { describe, expect, it } from 'vitest'
import { formatDb, formatHz, logTicks } from './format'

describe('format', () => {
  it('formats frequencies', () => {
    expect(formatHz(440)).toBe('440 Hz')
    expect(formatHz(1000)).toBe('1 kHz')
    expect(formatHz(2500)).toBe('2.5 kHz')
  })
  it('formats decibels with sign', () => {
    expect(formatDb(3)).toBe('+3.0 dB')
    expect(formatDb(-2)).toBe('-2.0 dB')
    expect(formatDb(0)).toBe('0.0 dB')
  })
  it('returns ticks inside the range', () => {
    expect(logTicks(100, 1000)).toEqual([100, 200, 500, 1000])
  })
})
