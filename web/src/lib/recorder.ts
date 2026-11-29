// Raw microphone capture. Browser "enhancements" are disabled because echo cancellation,
// noise suppression and auto-gain all invalidate a frequency-response measurement.

const WORKLET_SOURCE = `
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) this.port.postMessage(ch.slice(0))
    return true
  }
}
registerProcessor('capture', Capture)
`

export interface RecordingResult {
  samples: Float32Array
  sampleRate: number
  trackSettings: MediaTrackSettings
}

export class Recorder {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private chunks: Float32Array[] = []
  private settings: MediaTrackSettings = {}
  private player: AudioBufferSourceNode | null = null
  onLevel: ((peak: number) => void) | null = null

  get isRecording(): boolean {
    return this.node !== null
  }

  async start(sampleRate = 48000, deviceId?: string): Promise<MediaTrackSettings> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
        sampleRate,
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      },
    })
    this.settings = this.stream.getAudioTracks()[0].getSettings()

    this.ctx = new AudioContext({ sampleRate })
    const url = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'application/javascript' }))
    await this.ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)

    const source = this.ctx.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(this.ctx, 'capture')
    this.chunks = []
    this.node.port.onmessage = (e: MessageEvent<Float32Array>) => {
      this.chunks.push(e.data)
      if (this.onLevel) {
        let peak = 0
        for (const s of e.data) peak = Math.max(peak, Math.abs(s))
        this.onLevel(peak)
      }
    }
    const mute = this.ctx.createGain()
    mute.gain.value = 0 // keep the graph running without monitoring the mic
    source.connect(this.node).connect(mute).connect(this.ctx.destination)
    return this.settings
  }

  /** Play the test signal through the same AudioContext so start time is known. */
  async play(signal: ArrayBuffer): Promise<void> {
    if (!this.ctx) throw new Error('Start recording first')
    const buffer = await this.ctx.decodeAudioData(signal.slice(0))
    this.player = this.ctx.createBufferSource()
    this.player.buffer = buffer
    this.player.connect(this.ctx.destination)
    await new Promise<void>((resolve) => {
      this.player!.onended = () => resolve()
      this.player!.start()
    })
  }

  async stop(): Promise<RecordingResult> {
    const sampleRate = this.ctx?.sampleRate ?? 48000
    this.player?.stop()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.node?.disconnect()
    await this.ctx?.close()

    const total = this.chunks.reduce((n, c) => n + c.length, 0)
    const samples = new Float32Array(total)
    let offset = 0
    for (const c of this.chunks) {
      samples.set(c, offset)
      offset += c.length
    }
    const result = { samples, sampleRate, trackSettings: this.settings }
    this.ctx = null
    this.stream = null
    this.node = null
    this.player = null
    this.chunks = []
    return result
  }
}
