import type {
  EqSettings,
  ExportFormat,
  MeasurementSettings,
  Profile,
  RenderSettings,
} from './types'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
  /** True when the backend route has not been built yet. */
  get notImplemented(): boolean {
    return this.status === 404 || this.status === 501
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = await res.json()
      detail = body.detail ?? detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, String(detail))
  }
  return (await res.json()) as T
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export interface JobEvent {
  status: string
  progress: number
  profile_id?: string
  error?: string
}

export const api = {
  health: () => request<{ status: string }>('/api/health'),
  version: () => request<{ version: string }>('/api/version'),

  createSession: (settings: MeasurementSettings) =>
    request<{ id: string }>('/api/sessions', json(settings)),

  signalUrl: (sessionId: string) => `/api/signal?session=${encodeURIComponent(sessionId)}`,

  uploadRecording: (sessionId: string, file: Blob, filename: string) => {
    const form = new FormData()
    form.append('file', file, filename)
    return request<{ ok: boolean; warnings: string[] }>(
      `/api/sessions/${sessionId}/recording`,
      { method: 'POST', body: form },
    )
  },

  analyze: (sessionId: string) =>
    request<{ job_id: string }>(`/api/sessions/${sessionId}/analyze`, { method: 'POST' }),

  /** Progress via Server-Sent Events. Returns a function that stops watching. */
  watchJob: (jobId: string, onEvent: (e: JobEvent) => void): (() => void) => {
    const es = new EventSource(`/api/jobs/${jobId}/events`)
    es.onmessage = (m) => {
      const data = JSON.parse(m.data) as JobEvent
      onEvent(data)
      if (data.status === 'done' || data.status === 'error') es.close()
    }
    es.onerror = () => {
      onEvent({ status: 'error', progress: 0, error: 'Lost connection to the server' })
      es.close()
    }
    return () => es.close()
  },

  listProfiles: () => request<Profile[]>('/api/profiles'),
  getProfile: (id: string) => request<Profile>(`/api/profiles/${id}`),

  designEq: (profileId: string, settings: EqSettings) =>
    request<{ bands: unknown[]; correction_db: number[]; residual_rms_db: number }>(
      `/api/profiles/${profileId}/eq`,
      json(settings),
    ),

  exportUrl: (profileId: string, format: ExportFormat) =>
    `/api/profiles/${profileId}/export?format=${format}`,

  render: (file: File, settings: RenderSettings) => {
    const form = new FormData()
    form.append('file', file)
    form.append('settings', JSON.stringify(settings))
    return request<{ id: string }>('/api/render', { method: 'POST', body: form })
  },
  renderDownloadUrl: (id: string) => `/api/render/${id}/download`,
}
