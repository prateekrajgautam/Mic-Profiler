/** Encode mono float samples as a 32-bit float WAV file (lossless). */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const bytesPerSample = 4
  const dataSize = samples.length * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const v = new DataView(buffer)
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  v.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  v.setUint32(16, 16, true) // fmt chunk size
  v.setUint16(20, 3, true) // format 3 = IEEE float
  v.setUint16(22, 1, true) // channels
  v.setUint32(24, sampleRate, true)
  v.setUint32(28, sampleRate * bytesPerSample, true) // byte rate
  v.setUint16(32, bytesPerSample, true) // block align
  v.setUint16(34, 32, true) // bits per sample
  writeStr(36, 'data')
  v.setUint32(40, dataSize, true)
  for (let i = 0; i < samples.length; i++) v.setFloat32(44 + i * 4, samples[i], true)

  return new Blob([buffer], { type: 'audio/wav' })
}

export function peakDbfs(samples: Float32Array): number {
  let peak = 0
  for (const s of samples) peak = Math.max(peak, Math.abs(s))
  return peak === 0 ? -Infinity : 20 * Math.log10(peak)
}
