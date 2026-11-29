import { describe, expect, it } from 'vitest'
import { encodeWav, peakDbfs } from './wav'

describe('encodeWav', () => {
  it('writes a valid float WAV header and data', async () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1])
    const buf = await encodeWav(samples, 48000).arrayBuffer()
    const v = new DataView(buf)
    const tag = (o: number) => String.fromCharCode(...new Uint8Array(buf, o, 4))
    expect(tag(0)).toBe('RIFF')
    expect(tag(8)).toBe('WAVE')
    expect(v.getUint16(20, true)).toBe(3) // IEEE float
    expect(v.getUint32(24, true)).toBe(48000)
    expect(v.getUint32(40, true)).toBe(samples.length * 4)
    expect(v.getFloat32(44 + 4, true)).toBeCloseTo(0.5)
    expect(buf.byteLength).toBe(44 + samples.length * 4)
  })

  it('computes peak level', () => {
    expect(peakDbfs(new Float32Array([0.1, -0.5]))).toBeCloseTo(-6.02, 1)
    expect(peakDbfs(new Float32Array([0, 0]))).toBe(-Infinity)
  })
})
