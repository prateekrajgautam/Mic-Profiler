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
cp .env.example .env     # set IMAGE=yourname/mic-profiler (Docker Hub) if pulling a published image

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
npm test             # vitest unit tests
npm run lint         # oxlint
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

## Test

### Automated tests

```bash
# One-time setup (Python 3.11+)
make setup                      # creates backend/.venv and installs requirements-dev.txt

# Lint + unit/API tests
make lint
make test                       # same as: cd backend && .venv/bin/pytest -q

# Frontend: lint, tests, production build
make web-test

# Test the container the way production runs it (read-only fs, no capabilities)
make docker-build TAG=dev
make docker-smoke TAG=dev       # starts the image and checks /api/health
```

Every DSP change needs a synthetic ground-truth test (apply a known EQ to the test signal, recover it within 0.5 dB). See `.claude/agents/audio-qa-tester.md` for the virtual-mic method.

### Manual trial run (end to end)

```bash
# 1. Start the app
docker compose up -d --build            # or: make run-api  +  make run-web

# 2. Open http://localhost:8000 (mic capture works on localhost; use HTTPS elsewhere)
# 3. New session -> mode "Acoustic", enter the mic name, keep the default settings
# 4. Play the test signal and record in-app (or download the WAV, record elsewhere, upload)
#    - Quiet room, mic about 15 cm from the speaker, volume low enough to avoid clipping
# 5. Check the Validation screen: no clipping, noise floor acceptable, drift small
# 6. Results: response curve, distortion, confidence score and warnings
# 7. Tweak the EQ, export for your tool (e.g. Equalizer APO .txt), apply it, and listen
# 8. "Correct a recording": upload any file from the same mic, choose the profile, normalise
```

## Build

```bash
# --- Docker image (single arch, local) ---
make docker-build IMAGE=yourname/mic-profiler TAG=0.1.0

# --- Docker image (multi-arch amd64 + arm64, pushed) ---
docker login
make docker-push IMAGE=yourname/mic-profiler TAG=0.1.0

# --- Desktop app (run on each target OS; PyInstaller does not cross-compile) ---
(cd web && npm ci && npm run build)       # 1. frontend
make sidecar                              # 2. frozen Python server + smoke test
make desktop                              # 3. installer in desktop/electron/release/
```

## Deploy

### A. Docker Compose on a server (Docker Hub image)

```bash
# On the server (any Linux with Docker + the compose plugin)
sudo mkdir -p /opt/mic-profiler && cd /opt/mic-profiler

# Copy docker-compose.yml, .env.example and deploy/Caddyfile here, then:
cp .env.example .env
# Edit .env:
#   IMAGE=yourname/mic-profiler     # Docker Hub repo
#   TAG=0.1.0                       # a version tag, or latest
#   MICPROFILER_DOMAIN=mic.example.com   # only for the HTTPS proxy

# Start (HTTP on :8000; fine behind your own reverse proxy)
docker compose pull && docker compose up -d

# Or with built-in HTTPS via Caddy (ports 80/443 must be reachable)
docker compose --profile proxy up -d

# Verify
docker compose ps
curl -f http://localhost:8000/api/health
```

### B. Update and roll back

```bash
# Update to a new version
sed -i 's/^TAG=.*/TAG=0.2.0/' .env
docker compose pull && docker compose up -d

# Roll back: set the previous tag and recreate
sed -i 's/^TAG=.*/TAG=0.1.0/' .env
docker compose up -d

# Back up profiles/settings (the named volume)
docker run --rm -v mic-profiler_micprofiler-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/micprofiler-data-$(date +%F).tgz -C /data .
```

### C. Behind an existing reverse proxy (Caddy / Nginx / Traefik)

```bash
# Keep only the app container (no --profile proxy) and proxy to port 8000.
# Requirements: HTTPS (mic capture), websocket/SSE passthrough, request body limit >= 520 MB.
# Caddy example:
#   mic.example.com {
#       request_body { max_size 520MB }
#       reverse_proxy 127.0.0.1:8000
#   }
```

### D. Desktop distribution

Attach the installers from CI to a GitHub Release (done automatically by `.github/workflows/release.yml` on a version tag). Sign macOS (notarisation) and Windows builds before public release.

## CI/CD

Two pipelines are included; use either or both.

| Pipeline | File | Does |
|----------|------|------|
| **Jenkins** | `Jenkinsfile` | lint + tests, build image, smoke test, push to **Docker Hub**, optional SSH deploy |
| **GitHub Actions** | `.github/workflows/release.yml` | multi-arch image to GHCR, desktop installers (Windows/macOS/Linux), draft GitHub Release |

### Jenkins setup

```bash
# 1. Agent: Linux with Docker. For multi-arch builds, install QEMU emulators once:
docker run --privileged --rm tonistiigi/binfmt --install all

# 2. Jenkins plugins: Pipeline, Docker Pipeline, Credentials Binding, SSH Agent

# 3. Credentials (Manage Jenkins -> Credentials):
#    dockerhub-credentials  Username with password  (Docker Hub user + access token)
#    deploy-ssh-key         SSH private key         (only if you use the DEPLOY stage)

# 4. Edit Jenkinsfile: set DOCKERHUB_REPO = 'yourname/mic-profiler'

# 5. Create a "Multibranch Pipeline" job pointing at this repo; enable "Discover tags".
```

What the pipeline does:

```bash
# Every branch/PR : Version -> Backend lint+tests -> Frontend (if web/ exists) -> Build image -> Smoke test
# main branch     : ... + push  yourname/mic-profiler:<branch>-<sha>  and  :latest
# tag v1.2.3      : ... + push  yourname/mic-profiler:1.2.3           and  :latest
# Build with parameters:
#   PUSH_IMAGE  (default true)   MULTI_ARCH (default true: amd64 + arm64)
#   DEPLOY (default false) + DEPLOY_HOST / DEPLOY_USER / DEPLOY_DIR
#     -> ssh to the host, then: docker compose pull && docker compose up -d with the new TAG
```

Release flow:

```bash
git tag v0.1.0
git push origin v0.1.0
# Jenkins builds, tests and pushes yourname/mic-profiler:0.1.0 and :latest.
# GitHub Actions (if enabled) also publishes desktop installers to a draft release.
```

## Project structure

```
mic-profiler/
├── backend/        # FastAPI app (app/) and pure DSP library (core/)
├── web/            # React + TypeScript (Vite) frontend: 5-step wizard UI
├── desktop/        # Electron shell
├── docker/         # Dockerfile
├── deploy/         # Caddy reverse-proxy config
├── scripts/        # build-sidecar.sh, smoke-test.sh
├── Jenkinsfile     # test, build, push to Docker Hub, optional deploy
├── Makefile        # make setup | lint | test | docker-build | docker-push ...
├── docker-compose.yml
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
make lint && make test      # DSP changes need a synthetic ground-truth test
make web-test
```

- DSP changes must include a test that recovers a known EQ within 0.5 dB.
- New export formats need a golden-file test and an import check in the target app.

## Privacy

Uploaded audio is deleted after analysis unless you opt to keep it. Profiles contain measurements only, never audio. The desktop app runs entirely on your machine.

## License

TBD. Add a `LICENSE` file before publishing.
