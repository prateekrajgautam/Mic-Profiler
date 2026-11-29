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

### Docker image

```bash
# Single-arch, local (also what `docker compose up --build` does)
make docker-build IMAGE=yourname/mic-profiler TAG=0.1.0

# Multi-arch (amd64 + arm64) and push to Docker Hub
docker login
make docker-push IMAGE=yourname/mic-profiler TAG=0.1.0

# If a build fails oddly, rebuild without cache
docker compose build --no-cache
```

### Desktop app (Windows, macOS, Linux)

The desktop app is an **Electron** window that starts a bundled copy of the Python server on a random local port (`127.0.0.1`) and opens the web UI. End users do **not** need Docker, Python or Node.

```
Electron window ──► frozen Python server (PyInstaller, includes the web UI + DSP libs)
```

**Important:** each OS must be built on that OS (PyInstaller cannot cross-compile). Use a Windows machine/VM for the Windows installer, a Mac for the macOS `.dmg`, and Linux for AppImage/`.deb`. The easiest way to get all three is CI (see [CI/CD](#cicd)).

#### 1. Prerequisites (on the build machine)

```bash
# All platforms
#   Node.js 22+, npm 10+
#   Python 3.11 or 3.12 (64-bit) with pip and venv
#   git, curl, bash

# Windows: run the steps below in "Git Bash" (installed with Git for Windows).
#   Python from python.org (tick "Add to PATH"), Node from nodejs.org.

# macOS: Xcode command line tools
xcode-select --install

# Debian/Ubuntu: tools for the .deb/AppImage targets and the Electron runtime
sudo apt-get install -y python3-venv curl libfuse2 fakeroot dpkg

# NixOS: PyInstaller/AppImage output built inside the Nix store can embed Nix paths
#   and will not run on other distros. Build the Linux package in CI, an Ubuntu VM,
#   or an Ubuntu container instead.
```

#### 2. Build, step by step

```bash
# Run from the repository root

# 2a. Build the web UI  ->  web/dist/
(cd web && npm ci && npm run build)

# 2b. Freeze the Python server  ->  dist-sidecar/micprofiler-server/
#     Use a virtualenv so only the needed packages are bundled.
python3 -m venv .venv && source .venv/bin/activate      # Windows Git Bash: source .venv/Scripts/activate
bash scripts/build-sidecar.sh
#     The script installs PyInstaller + backend deps, freezes the server, then starts it
#     and checks /api/health. It must end with "sidecar OK". Expect ~200 MB and 1-3 minutes.

# 2c. Package the desktop app  ->  desktop/electron/release/
cd desktop/electron
npm install
npm run dist                    # builds the installers for the OS you are on
cd ../..
```

Shortcut with `make`: `make sidecar && make desktop` (after step 2a).

#### 3. What you get

| Build OS | Output in `desktop/electron/release/` |
|----------|---------------------------------------|
| Windows | `Mic Profiler Setup <version>.exe` (installer) and a portable `.exe` |
| macOS | `Mic Profiler-<version>-arm64.dmg` and `-x64.dmg` (see note below) |
| Linux | `Mic Profiler-<version>.AppImage` and `mic-profiler-desktop_<version>_amd64.deb` |

```bash
# Faster loop while developing: package an unpacked app only (no installer)
cd desktop/electron && npx electron-builder --dir

# Run the desktop shell directly, without packaging (needs dist-sidecar/ from step 2b)
cd desktop/electron && npm install && npm start
```

macOS note: PyInstaller output is for the CPU of the machine that built it. An Apple Silicon Mac produces an arm64 server, so the `x64` dmg only works if you also build on an Intel Mac (CI does both). To build only one architecture locally, run `npx electron-builder --mac --arm64` (or `--x64`).

#### 4. Test the installer (clean machine or VM)

```bash
# 1. Install it, launch "Mic Profiler": the window should open within a few seconds
# 2. Header badge shows "API online"
# 3. Allow microphone access when asked (macOS: System Settings -> Privacy -> Microphone)
# 4. Record a short take, or use "Explore with demo data"
# 5. Quit the app and confirm the background server stopped (no leftover micprofiler-server process)
# App data (profiles, settings) lives in the OS user-data folder:
#   Windows %APPDATA%/Mic Profiler   macOS ~/Library/Application Support/Mic Profiler   Linux ~/.config/Mic Profiler
```

#### 5. Before sharing publicly

```bash
# Replace placeholders in desktop/electron/package.json: author email, homepage, appId.
# Add an app icon: desktop/electron/build/icon.png (512x512 or larger); electron-builder converts it.
# Windows: sign the .exe with a code-signing certificate, or SmartScreen will warn users.
# macOS: sign + notarise (Apple Developer account), or Gatekeeper will block the app.
#   Set CSC_LINK, CSC_KEY_PASSWORD, APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD, APPLE_TEAM_ID.
# Auto-update (optional): add electron-updater pointing at your GitHub Releases.
```

#### Troubleshooting

| Problem | Fix |
|---------|-----|
| `web/dist missing` | Run step 2a first |
| `sidecar failed health check` | Run `dist-sidecar/micprofiler-server/micprofiler-server --port 8000` and read the error; usually a missing hidden import (add `--hidden-import <module>` in `scripts/build-sidecar.sh`) |
| App window opens blank or "Server did not start" | The packaged `server/` folder is missing: rerun steps 2b and 2c in order |
| Microphone not detected | Check OS privacy settings; the app only grants the mic to its own local origin |
| Very large installer | Expected (numpy + scipy + Chromium). Use the `--onedir` build as configured; do not switch to `--onefile` (slow startup) |
| `npm ci` complains about the lockfile | Delete `node_modules`, run `npm install` once, commit the updated `package-lock.json` |

#### Build all three in CI

```bash
git tag v0.1.0 && git push origin v0.1.0
# .github/workflows/release.yml builds Linux, Windows, macOS arm64 and macOS Intel installers
# and attaches them to a draft GitHub Release (verify the runner labels in the workflow first).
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
