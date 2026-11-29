# AGENTS.md — Mic Profiler

Shared instructions for every agent working in this repo. Read `PRD.md` first.

## Product in one line
Play test notes → user records with a mic → analyse response/distortion/noise → output a mic profile and corrective EQ (exportable) → optionally correct and normalise later recordings.

## Principles
1. **Honesty over polish.** Always report the measurement mode and confidence. Never claim the result is the "pure mic response" in acoustic mode.
2. **DSP is tested.** Every DSP function needs a unit test using synthetic signals with a known answer (e.g. apply a known EQ, recover it within 0.5 dB).
3. **Safe by default.** Cap boosts, avoid boosting into the noise floor, auto pre-gain to prevent clipping.
4. **Deterministic.** Same input + settings = same output. Seed any randomness.
5. **Privacy.** Uploaded audio is temporary; profiles never embed audio.
6. **Versioned schemas.** `profile.json` and `manifest.json` carry a `schema_version`.

## Conventions
- Python 3.11+, type hints, `ruff` + `pytest`. DSP code lives in `core/` with no web-framework imports.
- Frontend: React + TypeScript, strict mode.
- Frequencies in Hz, gains in dB, Q dimensionless, time in seconds. Document units in every function.
- Default internal sample rate: 48 kHz, float32/64 processing.
- Smoothing and grids: fractional-octave, log-spaced.

## Agent roster
| Agent | Owns |
|-------|------|
| `dsp-engineer` | Signal generation, analysis, EQ fitting |
| `backend-engineer` | API, storage, jobs, validation |
| `frontend-engineer` | UI, charts, tweak controls, A/B audition |
| `export-specialist` | EQ export formats and import tests |
| `audio-qa-tester` | Synthetic-mic test harness, regression, listening checklist |
| `devops-packager` | Docker, compose, CI, sidecar and desktop packaging |

## Skills
Use the skills in `.claude/skills/` for repeatable procedures: `test-signal-generator`, `mic-analysis`, `correction-eq-design`, `eq-export-formats`, `audio-correction-render`.

## Definition of done
- Tests pass, including synthetic-mic round trip.
- Parameters documented in the UI and PRD §8.
- Warnings surfaced for any limitation.
- No new export format ships without a documented import test.
