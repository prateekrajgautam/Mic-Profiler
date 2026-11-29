# Mic Profiler — Product Requirements Document

**Status:** Draft v0.1  |  **Owner:** Yash  |  **Working name:** Mic Profiler

## 1. Summary

Mic Profiler measures a microphone's real-world behaviour and turns it into a **corrective EQ profile** users can load into the tools they already use (Audacity, VST hosts/DAWs, Equalizer APO, etc.).

Flow:

1. The app **plays a known test signal**: all 88 piano keys, chords, scales (plus optional sweep/noise).
2. The user **records it with the mic under test** and uploads the file.
3. The app **analyses** frequency response, distortion, noise, level and more, and produces a **mic profile** and a **corrective EQ**.
4. Later, the user can **upload any recording** from that mic and get a **corrected, normalised** version using the stored profile.

## 2. Problem

- Most users have no way to know how their mic colours sound (proximity boost, presence peak, low-end roll-off, resonances).
- Professional measurement needs calibrated reference mics, REW expertise, or paid tools.
- Existing EQ presets are generic and not tied to the user's actual mic and room.

## 3. Goals and non-goals

### Goals
| # | Goal | Success metric |
|---|------|----------------|
| G1 | Produce a usable mic profile from a single recording session | Profile generated in < 30 s for a 5-minute upload |
| G2 | Produce a corrective EQ that measurably flattens the response | Residual deviation after correction ≤ ±2 dB (100 Hz–10 kHz) on validation recordings |
| G3 | Export to industry-standard formats | ≥ 5 export formats working (see §8) |
| G4 | Let users tweak every important parameter and see the effect live | Before/after curve updates in < 500 ms |
| G5 | Apply the stored profile to new recordings with safe normalisation | No clipping, loudness target hit within ±0.5 LU |
| G6 | Be honest about measurement limits | Confidence score and warnings shown for every profile |

### Non-goals (v1)
- Replacing calibrated measurement mics or acoustic treatment advice.
- Real-time (live) correction as a driver or VST plugin (roadmap, v2).
- Mic polar pattern measurement.
- Speech enhancement, denoising or de-reverb beyond EQ.

## 4. Users

| Persona | Need |
|---------|------|
| Podcaster / streamer | Make a cheap USB mic sound cleaner and consistent |
| Home-studio musician | Know the mic's colour; correct or intentionally keep it |
| Audio hobbyist / reviewer | Compare mics objectively |
| Educator / lab (e.g. course demos) | Teach frequency response and distortion with real data |

## 5. Critical measurement caveat (design constraint)

The app plays the test tones through a **speaker** and records them with a **mic** in a **room**. The measured response is therefore:

`mic response × speaker response × room response`

Playing 88 piano notes only samples discrete frequencies (27.5 Hz–4.19 kHz fundamentals; harmonics extend upward). To keep results trustworthy the app must offer **measurement modes**:

| Mode | Setup | Result accuracy |
|------|-------|-----------------|
| **A. Acoustic (default)** | Speaker → room → mic | Chain response; labelled "Mic + speaker + room" |
| **B. Reference-comparison** | Record same signal with a trusted reference mic (or a previously profiled mic), compare | Closest to true mic response |
| **C. Loopback / near-field** | Speaker placed very close, short distance, treated space | Reduced room influence |
| **D. Direct instrument** | User plays a real piano/keyboard with known spectrum | Informational only |

The UI must state which mode was used and show a **Confidence score** (§7.6). Piano-note harmonics should be used to infer response above 4 kHz, with an optional sweep/pink-noise segment recommended for full 20 Hz–20 kHz coverage.

## 6. User journey

1. **Create session** → choose mode, mic name, sample rate, speaker/mic distance.
2. **Download or play test signal** (88 keys, chords, scales, optional sweep) with on-screen guidance.
3. **Record** in any app; **upload** WAV/FLAC/AIFF (MP3 accepted with a warning).
4. **Auto-validate** upload: level, clipping, noise floor, alignment.
5. **Analysis** runs; progress shown.
6. **Results dashboard**: response curve, distortion, noise, per-note table.
7. **Tweak** correction options; hear and see before/after.
8. **Export** EQ / save profile.
9. **Later**: upload a new recording → pick profile → render corrected audio.

## 7. Functional requirements

### 7.1 Test signal generation
- FR-1: Generate all 88 keys (A0–C8, A4 = 440 Hz, equal temperament; configurable tuning 415–466 Hz).
- FR-2: Each note: configurable duration (default 2 s), gap (0.5 s), velocity levels (soft/med/loud).
- FR-3: Generate triads/7ths for all 12 roots × major, minor, dim, aug, sus2, sus4, maj7, min7, dom7; major/minor/chromatic/pentatonic/modes scales.
- FR-4: Timbre options: pure sine, additive "piano-like" harmonic stack, optional sampled piano.
- FR-5: Optional log sweep and pink noise segments; sync chirp at start and end for time alignment and clock-drift estimate.
- FR-6: Output WAV (24-bit, 48 kHz default) plus a machine-readable **manifest JSON** (note, start time, expected frequency).

### 7.2 Upload and validation
- FR-7: Accept WAV, FLAC, AIFF, MP3/M4A (warn: lossy). Max 500 MB.
- FR-8: Detect clipping, DC offset, silence, low SNR, wrong sample rate, mono/stereo issues, and report fix suggestions.
- FR-9: Align recording to manifest using sync chirps; compensate for drift.

### 7.3 Analysis (metrics)
| Metric | Method | Notes |
|--------|--------|-------|
| Frequency response | Per-note fundamental + harmonic magnitude vs expected; interpolated to 1/24-oct grid | Smoothing selectable |
| Sensitivity / level offset | RMS/peak relative to reference | dBFS |
| THD / THD+N per note | FFT harmonic energy ratio | Show vs frequency and vs level |
| IMD (from chords) | Intermodulation products | Detects non-linearity |
| Noise floor / SNR | Silent gaps in test signal | A-weighted and unweighted |
| Dynamic range / compression | Soft vs loud velocity levels | Non-linearity indicator |
| Resonances / peaks / dips | Peak detection with Q estimate | Used for notch suggestions |
| Roll-off points | −3 dB low/high corners | |
| Proximity-effect hint | Low-frequency lift vs distance (if distance given) | Informational |
| Phase / group delay | Optional (sweep mode) | |
| Clipping / overload headroom | Sample statistics | |
| Confidence score | Coverage, SNR, repeatability, drift, mode | 0–100 |

### 7.4 Mic profile
- FR-10: Profile = JSON (versioned schema) with metadata, response curve, distortion, noise, confidence, mode, and settings used.
- FR-11: Save/load/compare/delete profiles; compare two profiles on one chart.
- FR-12: Profiles stored per user; export/import as `.micprofile.json`.

### 7.5 Corrective EQ design
- FR-13: Inverse of measured response relative to a **target curve** (see tweakables).
- FR-14: Fit to a limited number of **parametric bands** (biquads) and/or **FIR** and/or **graphic EQ** layout.
- FR-15: Safety limits: max boost, max cut, boost limited where SNR is poor, Q limits, auto pre-gain to avoid clipping.
- FR-16: Live before/after plot with residual error and per-band table.

### 7.6 Confidence and warnings
Warn when: room modes dominate low end; speaker roll-off likely; coverage gaps; SNR < 30 dB; clipping; high drift; lossy upload.

### 7.7 Correct-a-recording
- FR-17: Upload any audio, choose profile, apply correction (min-phase biquads or linear-phase FIR), then **normalise**.
- FR-18: Normalisation options: peak, RMS, LUFS (integrated), true-peak limit; optional gentle limiter.
- FR-19: Output WAV/FLAC/MP3; show before/after spectrum and loudness; A/B audition.
- FR-20: Batch mode (multiple files).

## 8. Tweakable options (UI controls)

### Measurement
| Option | Range / choices | Default |
|--------|-----------------|---------|
| Measurement mode | A / B / C / D | A |
| Note set | All 88 / octave subset / custom | All 88 |
| Include chords / scales | on/off per type | on |
| Timbre | sine / additive piano / sampled | additive |
| Duration per note | 0.5–5 s | 2 s |
| Velocity layers | 1–3 | 3 |
| Sweep + pink noise | on/off | on |
| Sample rate / bit depth | 44.1/48/96 kHz, 16/24/32f | 48 kHz / 24-bit |
| Mic distance / angle | cm / deg | 15 cm / 0° |
| Reference mic profile | none / saved profile | none |

### Analysis
| Option | Choices | Default |
|--------|---------|---------|
| Smoothing | none, 1/48, 1/24, 1/12, 1/6, 1/3 oct | 1/12 |
| Weighting | none / A / K | none |
| Frequency range | 20 Hz – 20 kHz adjustable | 40 Hz – 16 kHz |
| Harmonic orders for THD | 2–10 | 5 |
| Ignore room modes below | Off / 80–300 Hz | 150 Hz |
| Outlier rejection | on/off, strength | on |

### Correction EQ
| Option | Choices | Default |
|--------|---------|---------|
| Target curve | Flat / Broadcast voice / Studio vocal / Warm / Bright / Custom drawn / Import | Flat |
| Correction strength | 0–100 % | 100 % |
| Max boost | 0–12 dB | +6 dB |
| Max cut | 0–24 dB | −12 dB |
| Band count | 3–31 | 10 |
| Filter type | Parametric / Graphic / FIR / Hybrid | Parametric |
| Q range | 0.3–10 | 0.5–6 |
| Phase | Minimum / Linear | Minimum |
| High-pass filter | off / 20–200 Hz, 12/24 dB | off |
| Notch suggestions | on/off | on |
| Low-end handling | Correct / Ignore / Limit | Limit |
| Pre-gain | auto / manual | auto |
| Lock bands / manual edit | per band | — |

### Correct-a-recording
| Option | Choices | Default |
|--------|---------|---------|
| Profile | any saved | — |
| Strength | 0–100 % | 100 % |
| Normalisation | Peak / RMS / LUFS / none | LUFS −16 (voice) |
| True-peak ceiling | −0.1 to −3 dBTP | −1 dBTP |
| Limiter | off / soft / hard | soft |
| Output format | WAV / FLAC / MP3 | WAV 24-bit |

## 9. Export formats

| Target | Format | Priority |
|--------|--------|----------|
| Equalizer APO / Peace | `.txt` (`Filter N: ON PK Fc … Gain … Q …`, `Preamp`) | P0 |
| Audacity | Filter Curve EQ / Graphic EQ preset text (verify against current Audacity release) | P0 |
| Generic parametric | CSV + JSON (freq, gain, Q, type) | P0 |
| Convolution (any VST host, Reaper, etc.) | FIR impulse response WAV | P0 |
| REW-compatible | Text filter list | P1 |
| 31-band graphic EQ | Table of gains | P1 |
| Plugin-specific presets (e.g. proprietary EQs) | Documented manual-entry sheet (no proprietary binaries in v1) | P2 |
| PDF report | Charts + settings | P1 |
| VST3/CLAP plugin that loads the profile | v2 | P2 |

## 10. Non-functional requirements
- **Accuracy:** DSP validated against synthetic mics with known EQ curves (error ≤ 0.5 dB).
- **Performance:** 5-min 48 kHz file analysed < 30 s.
- **Privacy:** Audio deleted after analysis unless the user opts in to store; profiles contain no audio.
- **Accessibility:** Keyboard navigable, colour-blind-safe charts.
- **Reliability:** Deterministic outputs for same input + settings.
- **Platform:** Modern desktop browsers first, responsive for mobile upload.

## 11. Proposed architecture

```
Frontend (React + TypeScript, Web Audio API, Canvas/D3 charts)
   │  upload / settings / live preview
   ▼
API (FastAPI)
   ├── signal-gen      numpy/scipy  → WAV + manifest
   ├── analysis        scipy, librosa (optional) → profile.json
   ├── eq-design       scipy.signal (biquad/FIR fit, optimisation)
   ├── exporters       APO / Audacity / CSV / FIR WAV / PDF
   └── render          apply EQ + loudness (pyloudnorm) → audio
Storage: SQLite/Postgres (profiles) + object store (temporary audio)
```

Open decision: run DSP server-side (Python, simplest, best libraries) vs fully client-side (WASM, best privacy). Recommendation: **server-side for v1**, abstract the DSP layer so it can move to WASM.

## 12. Milestones

| Phase | Scope |
|-------|-------|
| M0 | Spike: generate signal, record, extract per-note magnitudes, validate on synthetic EQ'd audio |
| M1 | Signal generator + upload + validation + response curve |
| M2 | Distortion/noise metrics + profile JSON + dashboard |
| M3 | Correction EQ design + tweak UI + APO/CSV/FIR export |
| M4 | Audacity/REW exports + correct-a-recording + loudness normalisation |
| M5 | Confidence scoring, reports, batch, polish, beta |

## 13. Risks

| Risk | Mitigation |
|------|-----------|
| Speaker/room contaminate measurement | Modes A–D, confidence score, reference-mic comparison |
| Sparse frequency sampling (88 notes) | Harmonic analysis + sweep/noise segments |
| Over-correction harms sound | Strength slider, boost/cut limits, A/B audition |
| Export format drift (Audacity etc.) | Format tests per release; manual-entry fallback |
| Lossy/low-quality uploads | Validation + warnings |

## 14. Open questions
1. Is a reference mic expected in v1, or is Mode A the main path?
2. Accounts and cloud-stored profiles, or local-only?
3. Should the app output a real-time VST in v2?
4. Language/stack preference for the team?

## 15. Repository layout for AI agents

```
mic-profiler/
├── PRD.md
├── AGENTS.md                     # shared rules for all agents
└── .claude/
    ├── agents/                   # subagents (roles)
    │   ├── dsp-engineer.md
    │   ├── backend-engineer.md
    │   ├── frontend-engineer.md
    │   ├── export-specialist.md
    │   └── audio-qa-tester.md
    └── skills/                   # reusable procedures
        ├── test-signal-generator/SKILL.md
        ├── mic-analysis/SKILL.md
        ├── correction-eq-design/SKILL.md
        ├── eq-export-formats/SKILL.md
        └── audio-correction-render/SKILL.md
```

```bash
# Bootstrap the repo (run from your projects directory)
mkdir -p mic-profiler && cd mic-profiler
git init

# Copy PRD.md, AGENTS.md and the .claude/ folder into this directory
# Claude Code picks up .claude/agents and .claude/skills automatically

# Python environment for the DSP/API side
python -m venv .venv && source .venv/bin/activate
pip install numpy scipy soundfile pyloudnorm fastapi uvicorn pytest

# Frontend
npm create vite@latest web -- --template react-ts
```
