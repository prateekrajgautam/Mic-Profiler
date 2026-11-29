# 🎙️ Mic Profiler

**Measure your microphone. Get a corrective EQ. Fix your recordings.**

Mic Profiler plays a known test signal (all 88 piano keys, chords, scales, optional sweep), analyses what your microphone recorded, and produces a **mic profile** plus a **corrective EQ** you can load into Audacity, Equalizer APO, your DAW or any convolution/VST host. Later, upload any recording from the same mic and it will apply the correction and normalise the loudness for you.

[![Release](https://img.shields.io/github/v/release/OWNER/mic-profiler?include_prereleases)](https://github.com/OWNER/mic-profiler/releases)
[![Docker](https://img.shields.io/badge/ghcr.io-mic--profiler-blue)](https://github.com/OWNER/mic-profiler/pkgs/container/mic-profiler)
[![License](https://img.shields.io/badge/license-TBD-lightgrey)](#license)

> **Status:** early development (v0.1 scaffold). See [`PRD.md`](PRD.md) and [`DESIGN.md`](DESIGN.md) for the full plan.

---

## Features

- **Test signal generator:** 88 keys (A0–C8), chords (triads and sevenths, all 12 roots), scales and modes, sync chirps, optional log sweep and pink noise
- **In-app recording or upload:** raw browser capture (echo cancellation, noise suppression and auto-gain disabled) or upload WAV / FLAC / AIFF (MP3/M4A with a warning)
- **Analysis:** frequency response, THD / THD+N, intermodulation, noise floor and SNR, dynamic range, resonances, roll-off corners, clipping and drift checks, confidence score
- **Corrective EQ designer:** target curves, strength, boost/cut limits, band count, parametric / graphic / FIR, minimum or linear phase, high-pass, notch suggestions, live before/after plot
- **Export:** Equalizer APO / Peace, Audacity, CSV/JSON, FIR impulse-response WAV, REW-style list, 31-band graphic table, PDF report
- **Correct a recording:** apply a saved profile, then normalise (peak / RMS / LUFS / true-peak) with a limiter and level-matched A/B audition
- **Runs anywhere:** web app, Docker (amd64 + arm64) and desktop apps for Windows, macOS and Linux

## How it works

```
 Play test signal ──► Record with the mic under test ──► Upload / capture
        │
        ▼
 Align (sync chirps) ► Analyse ► Mic profile (JSON) ► Design corrective EQ
        │
        ▼
 Tweak options ► Export EQ  ─or─  Correct & normalise any later recording
```

## ⚠️ Measurement accuracy

If the test tones are played through a speaker, the recording captures **mic × speaker × room**, not the mic alone. Mic Profiler offers four measurement modes and shows a confidence score and warnings with every result.

| Mode | Setup | Result |
|------|-------|--------|
| A. Acoustic (default) | Speaker → room → mic | Labelled "mic + speaker + room" |
| B. Reference comparison | Same signal recorded with a trusted reference mic | Closest to the true mic response |
| C. Near-field / loopback | Speaker very close, quiet space | Reduced room influence |
| D. Direct instrument | Real piano/keyboard | Informational |

Piano notes only sample discrete frequencies, so the app uses their harmonics (and the optional sweep) to cover the high end.

## Quick start

### Option 1: Docker (recommended for self-hosting)

```bash
# Get the project and configure it
git clone https://github.com/OWNER/mic-profiler.git && cd mic-profiler
cp .env.example .env

# Start the app (http://localhost:8000)
docker compose up -d

# Check it is healthy
curl -f http://localhost:8000/api/health

# For LAN/remote access, browsers require HTTPS for microphone capture:
# set MICPROFILER_DOMAIN in .env, edit deploy/Caddyfile if needed, then
docker compose --profile proxy up -d
```

### Option 2: Desktop app

Download the installer for your OS from the [Releases](https://github.com/OWNER/mic-profiler/releases) page:

| OS | File |
|----|------|
| Windows | `.exe` installer or portable |
| macOS | `.dmg` (Apple Silicon and Intel) |
| Linux | `.AppImage` or `.deb` |

### Option 3: Run from source

```bash
# Backend (Python 3.11+)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal, Node 22+)
cd web
npm install
npm run dev          # http://localhost:5173, proxies /api to :8000
```

## Typical workflow

```bash
# 1. Create a session and pick a measurement mode + the mic's name
# 2. Play the test signal and record it (in-app) - or download it, record elsewhere, upload
# 3. Review results: response curve, distortion, noise, confidence, warnings
# 4. Tweak the EQ: target curve, strength, max boost/cut, bands, filter type, phase
# 5. Export to your tool: Equalizer APO / Audacity / CSV / FIR WAV / REW / PDF
# 6. Later: upload a new recording, choose the saved profile, correct + normalise
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `MICPROFILER_HOST` | `0.0.0.0` (Docker) / `127.0.0.1` (desktop) | Bind address |
| `MICPROFILER_PORT` | `8000` | HTTP port |
| `MICPROFILER_DATA_DIR` | `/data` | SQLite database and temporary audio |
| `MICPROFILER_MAX_UPLOAD_MB` | `500` | Upload size limit |
| `MICPROFILER_KEEP_AUDIO` | `false` | Keep uploaded audio after analysis |
| `MICPROFILER_WORKERS` | `2` | Parallel analysis processes |
| `MICPROFILER_LOG_LEVEL` | `info` | Log verbosity |

## Building

```bash
# Docker image (multi-arch)
docker buildx build --platform linux/amd64,linux/arm64 \
  -f docker/Dockerfile -t mic-profiler:dev .

# Desktop app (run on each target OS; PyInstaller does not cross-compile)
(cd web && npm ci && npm run build)
bash scripts/build-sidecar.sh
(cd desktop/electron && npm install && npm run dist)

# Release: tag it and CI publishes the Docker image and desktop installers
git tag v0.1.0 && git push --tags
```

## Project structure

```
mic-profiler/
├── backend/        # FastAPI app (app/) and pure DSP library (core/)
├── web/            # React + TypeScript frontend
├── desktop/        # Electron shell
├── docker/         # Dockerfile
├── deploy/         # Caddy reverse-proxy config
├── scripts/        # Build helpers (sidecar freezer)
├── .claude/        # AI agent and skill definitions
├── PRD.md          # Product requirements
├── DESIGN.md       # Technical design and staged delivery plan
└── AGENTS.md       # Shared rules for AI agents
```

## Roadmap

- [ ] Stage 0: core DSP library with synthetic virtual-mic tests
- [ ] Stage 1: web app (record, analyse, tweak, export)
- [ ] Stage 2: Docker image and Compose distribution
- [ ] Stage 3: desktop apps (Windows, macOS, Linux)
- [ ] Stage 4: signing, notarisation, auto-update
- [ ] Later: PWA, client-side (WASM) mode, real-time VST3/CLAP correction plugin

## Contributing

Contributions are welcome. Please read [`AGENTS.md`](AGENTS.md) for conventions first.

```bash
# Before opening a PR
cd backend && ruff check . && pytest      # DSP changes need a synthetic ground-truth test
cd ../web && npm run lint && npm test
```

- DSP changes must include a test that recovers a known EQ within 0.5 dB.
- New export formats need a golden-file test and an import check in the target app.

## Privacy

Uploaded audio is deleted after analysis unless you opt to keep it. Profiles contain measurements only, never audio. The desktop app runs entirely on your machine.

## License

TBD. Add a `LICENSE` file before publishing.
