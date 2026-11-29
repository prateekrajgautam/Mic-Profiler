import { useState } from 'react'
import { api, ApiError } from './api/client'
import type { EqSettings, MeasurementSettings, Profile } from './api/types'
import { HealthBadge } from './components/HealthBadge'
import { Notice } from './components/Controls'
import { demoProfile } from './lib/demo'
import { defaultEq, defaultMeasurement } from './lib/options'
import { CorrectPage } from './pages/CorrectPage'
import { RecordPage } from './pages/RecordPage'
import { ResultsPage } from './pages/ResultsPage'
import { SetupPage } from './pages/SetupPage'
import { TweakPage } from './pages/TweakPage'

const steps = ['Setup', 'Record', 'Results', 'Tweak & export', 'Correct audio'] as const

export default function App() {
  const [step, setStep] = useState(0)
  const [settings, setSettings] = useState<MeasurementSettings>(defaultMeasurement)
  const [eq, setEq] = useState<EqSettings>(defaultEq)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [error, setError] = useState('')

  const loadProfile = async (id: string) => {
    try {
      setProfile(await api.getProfile(id))
      setError('')
      setStep(2)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e))
    }
  }

  return (
    <div className="app">
      <header>
        <h1>🎙️ Mic Profiler</h1>
        <HealthBadge />
      </header>
      <nav aria-label="Steps">
        {steps.map((name, i) => (
          <button key={name} className={i === step ? 'tab active' : 'tab'} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
            {i + 1}. {name}
          </button>
        ))}
      </nav>
      <main>
        {error && <Notice kind="error">{error}</Notice>}
        {step === 0 && <SetupPage value={settings} onChange={setSettings} onNext={() => setStep(1)} />}
        {step === 1 && <RecordPage settings={settings} onProfile={loadProfile} onSkipToDemo={() => { setProfile(demoProfile()); setStep(2) }} />}
        {step === 2 && <ResultsPage profile={profile} onNext={() => setStep(3)} />}
        {step === 3 && <TweakPage profile={profile} eq={eq} onChange={setEq} />}
        {step === 4 && <CorrectPage profile={profile} />}
      </main>
    </div>
  )
}
