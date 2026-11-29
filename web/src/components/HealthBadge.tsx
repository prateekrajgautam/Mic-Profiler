import { useEffect, useState } from 'react'
import { api } from '../api/client'

export function HealthBadge() {
  const [state, setState] = useState<'checking' | 'ok' | 'down'>('checking')
  const [version, setVersion] = useState('')

  useEffect(() => {
    api.health().then(() => setState('ok')).catch(() => setState('down'))
    api.version().then((v) => setVersion(v.version)).catch(() => undefined)
  }, [])

  const text = state === 'ok' ? `API online${version ? ` · v${version}` : ''}` : state === 'down' ? 'API offline' : 'Checking API…'
  return <span className={`badge ${state}`}>{text}</span>
}
