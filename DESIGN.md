# Mic Profiler — Technical Design

Companion to `PRD.md`. Covers architecture, packaging and the staged delivery plan:
**web app → Docker image + compose → desktop apps (Windows / macOS / Linux)**.

## 1. Key decisions

| # | Decision | Choice | Why / alternative |
|---|----------|--------|-------------------|
| D1 | One codebase, three delivery forms | FastAPI backend serves the built React app | Same code path in browser, Docker and desktop |
| D2 | DSP location | Python (numpy/scipy) on the server | Best libraries; keep `core/` framework-free so it can move to WASM later |
| D3 | Jobs | In-process `ProcessPoolExecutor`, SQLite | No Redis/worker needed for single-node; add queue only if multi-user scale demands |
| D4 | Desktop shell | **Electron** + PyInstaller sidecar | Bundled Chromium = identical `getUserMedia` / raw-audio behaviour on every OS. Tauri is smaller but uses system WebViews (WebKitGTK mic support is unreliable); the Python sidecar already adds ~100 MB, so Electron's size penalty is small |
| D5 | HTTPS | Compose `proxy` profile (Caddy) | Browsers only allow mic capture on `https://` or `localhost` |
| D6 | Images | Multi-arch (amd64 + arm64) | Runs on home-lab x86 boxes and ARM SBCs/Apple Silicon |
| D7 | Data | SQLite + files under `/data` | Profiles are small JSON; audio is temporary |

## 2. Architecture

```
┌──────────────── Browser / Electron window ─────────────────┐
│ React + TS UI                                              │
│  • Web Audio: play test signal                             │
│  • getUserMedia (raw): record in-app  — or file upload     │
│  • Charts, tweak panel, A/B audition                       │
└───────────────┬────────────────────────────────────────────┘
                │ HTTP/JSON + multipart upload (+ SSE progress)
┌───────────────▼────────────────────────────────────────────┐
│ FastAPI  (app/)                                            │
│  routers: sessions · signal · analysis · profiles ·        │
│           eq · export · render · health                    │
│  jobs: ProcessPoolExecutor ──► core/ (pure DSP)            │
│  static: serves web/dist (SPA fallback)                    │
└───────────────┬────────────────────────────────────────────┘
                │
        SQLite + /data  (profiles, settings, temp audio)
```

## 3. Browser audio capture (important for accuracy)

```js
// Disable every browser "enhancement" or the measurement is invalid
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 1,
    sampleRate: 48000,        // a hint; read back the real rate from the track
  },
});
// Record with AudioWorklet -> Float32 PCM (not MediaRecorder: it is lossy/compressed)
// Play the test signal and record in the same AudioContext so start times are known;
// the sync chirps in the signal still handle residual latency + drift.
```

- Show the device's actual sample rate and the applied constraints in the session summary; warn if the browser ignored any.
- Fallback for users with external recorders: upload WAV/FLAC/AIFF.
- Desktop app: same code; Electron grants only the `media` permission to its own origin.

## 4. API surface (v1)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health`, `/api/version` | Liveness, build info |
| POST | `/api/sessions` | Create session (mode, mic name, distance, settings) |
| GET | `/api/signal?session=…` | Test signal WAV + `manifest.json` |
| POST | `/api/sessions/{id}/recording` | Upload or stream recorded audio |
| POST | `/api/sessions/{id}/analyze` | Start analysis job |
| GET | `/api/jobs/{id}/events` | SSE progress |
| GET/DELETE | `/api/profiles`, `/api/profiles/{id}` | List, fetch, delete |
| POST | `/api/profiles/{id}/eq` | Design EQ from tweak settings (live preview) |
| GET | `/api/profiles/{id}/export?format=apo\|audacity\|csv\|fir\|rew\|graphic31\|pdf` | Export |
| POST | `/api/render` | Apply profile + normalise an uploaded file |
| GET | `/api/render/{id}/download` | Fetch rendered audio |

OpenAPI schema is the contract; the frontend generates its TypeScript types from it.

## 5. Repository layout

```
mic-profiler/
├── PRD.md  DESIGN.md  AGENTS.md
├── backend/
│   ├── app/            # FastAPI (main.py, server.py, routers/, db.py, jobs.py)
│   ├── core/           # pure DSP: signal, analysis, eq, render, exporters
│   ├── tests/
│   └── requirements.txt
├── web/                # React + TS (Vite)
│   └── src/            # api/ (typed client) · lib/ (recorder, wav, EQ preview) ·
│                       # components/ (chart, controls) · pages/ (5 wizard steps)
├── docker/Dockerfile   # multi-stage: node build → python runtime
├── docker-compose.yml  # app + optional Caddy (profile: proxy)
├── deploy/Caddyfile
├── desktop/electron/   # main.js, package.json (electron-builder)
├── scripts/build-sidecar.sh
└── .github/workflows/release.yml
```

## 6. Data model

```sql
-- SQLite (backend/app/db.py)
sessions (id, created_at, mic_name, mode, settings_json, status)
profiles (id, session_id, created_at, mic_name, confidence, profile_json, schema_version)
eq_presets (id, profile_id, name, settings_json, bands_json)
jobs (id, kind, status, progress, error, created_at, finished_at)
-- audio files: /data/tmp/<session>/…  deleted after analysis unless "keep recording" is on
```

## 7. Frontend screens

1. **Setup** — mode (A–D), mic name, distance, note set, timbre, sample rate.
2. **Play & record** — level meter, countdown, progress through notes/chords/scales; or upload.
3. **Validation** — clipping, noise floor, sample rate, drift; actionable fixes.
4. **Results** — response curve, THD vs frequency, noise, per-note table, confidence + warnings.
5. **Tweak EQ** — every option from PRD §8, live before/after plot, residual error, A/B audition (level-matched).
6. **Export** — format picker, preview, download; save profile.
7. **Correct a recording** — pick profile, strength, normalisation, before/after metrics, download.

## 8. Configuration (env vars)

```bash
MICPROFILER_HOST=0.0.0.0          # bind address (desktop uses 127.0.0.1)
MICPROFILER_PORT=8000
MICPROFILER_DATA_DIR=/data        # SQLite + temp audio
MICPROFILER_STATIC_DIR=/app/static
MICPROFILER_MAX_UPLOAD_MB=500
MICPROFILER_KEEP_AUDIO=false      # delete uploads after analysis
MICPROFILER_WORKERS=2             # analysis process pool size
MICPROFILER_LOG_LEVEL=info
```

## 9. Staged delivery

Each stage ends with an exit check; do not start the next stage until it passes.

### Stage 0 — Core library (no UI)
```bash
# Goal: signal -> analysis -> EQ -> export works from the command line
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt pytest
pytest tests/                      # synthetic virtual-mic round trip must pass
# Exit: recovered response within 0.5 dB; residual after correction within PRD G2
```

### Stage 1 — Web app (local dev)
```bash
# Frontend already scaffolded in web/ (Vite + React + TypeScript, vitest, oxlint)
(cd web && npm install)

# Run both servers with hot reload
(cd backend && uvicorn app.main:app --reload --port 8000) &
(cd web && npm run dev)            # Vite proxy: /api -> http://localhost:8000
# Exit: full flow works in Chrome + Firefox: setup -> record -> results -> export
```

### Stage 2 — Docker image + Compose
```bash
# Build and run locally (HTTP, localhost only - mic works on localhost)
cp .env.example .env
docker compose up --build -d
curl -f http://localhost:8000/api/health

# HTTPS for LAN/remote use (mic capture needs a secure context)
# Edit deploy/Caddyfile with your hostname, then:
docker compose --profile proxy up -d

# Multi-arch image for distribution (also done by CI on tag)
docker buildx build --platform linux/amd64,linux/arm64 \
  -f docker/Dockerfile -t ghcr.io/<owner>/mic-profiler:0.1.0 --push .
# Exit: fresh machine can `docker compose up` and complete the whole flow
```

### Stage 3 — Desktop app (Electron + sidecar)
```bash
# 1. Build the frontend
(cd web && npm ci && npm run build)

# 2. Freeze the Python server into a sidecar (per-OS; PyInstaller can't cross-compile)
bash scripts/build-sidecar.sh      # -> dist-sidecar/micprofiler-server/

# 3. Package the desktop app on each OS (CI does this via matrix)
cd desktop/electron && npm install
npm run dist                       # electron-builder -> desktop/electron/release/
# Targets: Windows (NSIS + portable), macOS (dmg, arm64 + x64), Linux (AppImage + deb)
# Exit: install on a clean VM per OS; record, analyse, export without Docker or Python
```

### Stage 4 — Release engineering
```yaml
# .github/workflows/release.yml (already scaffolded). On tag v*:
#  - docker job   : multi-arch image -> ghcr.io
#  - desktop job  : matrix build on Linux, Windows, macOS arm64, macOS Intel
#  - artifacts    : attached to a draft GitHub Release
# Still to add before public release:
#  - macOS: Developer ID signing + notarisation (secrets: APPLE_ID, APPLE_TEAM_ID, CSC_LINK ...)
#  - Windows: code-signing certificate (SmartScreen reputation)
#  - Auto-update: electron-updater pointing at GitHub Releases
```

### Stage 4b — Jenkins pipeline (Docker Hub)
```bash
# Jenkinsfile: Version -> lint+tests -> (frontend) -> build -> smoke test -> push -> optional deploy
# Credentials: dockerhub-credentials (user + access token), deploy-ssh-key (optional)
# Tags: main -> :<branch>-<sha> + :latest;  v1.2.3 -> :1.2.3 + :latest;  other branches: no push
# Multi-arch via buildx needs QEMU/binfmt installed once on the agent (see README -> CI/CD)
```

### Stage 5 — Optional later
```bash
# - PWA install for the web build
# - Move core/ DSP to WASM (Pyodide or Rust) for a fully client-side, no-server mode
# - VST3/CLAP plugin that loads .micprofile.json for real-time correction
```

## 10. Platform matrix

| Target | Artifact | Built on | Notes |
|--------|----------|----------|-------|
| Web | static bundle served by FastAPI | any | needs HTTPS or localhost for mic |
| Docker | `ghcr.io/<owner>/mic-profiler` (amd64, arm64) | CI buildx | non-root, read-only rootfs, `/data` volume |
| Windows | `.exe` installer + portable | windows-latest | sign to avoid SmartScreen warnings |
| macOS | `.dmg` (arm64, x64) | macos runners | needs notarisation + mic entitlement |
| Linux | AppImage, `.deb` | ubuntu | PipeWire/PulseAudio handled by Chromium |

## 11. Security and privacy
- Container: non-root user, read-only root filesystem, `/tmp` as tmpfs, no extra capabilities.
- Uploads: size cap, content sniffing, sanitised filenames, decode in a subprocess with a time limit.
- No auth in single-user/desktop mode; if exposed on a network, put it behind the proxy profile and add basic auth or SSO at the proxy.
- Audio deleted after analysis by default; profiles never contain audio.
- Desktop: server binds to `127.0.0.1` on a random port; context isolation on, Node integration off.

## 12. Risks specific to packaging

| Risk | Mitigation |
|------|-----------|
| PyInstaller misses scipy/soundfile binaries | `--collect-all soundfile`, smoke-test the frozen binary in CI |
| Large installers (scipy) | onedir build, strip unused scipy submodules, accept ~150–250 MB |
| macOS Intel runner availability changes | Keep runner labels in one place in the workflow; verify before release |
| Browser ignores audio constraints | Read back track settings, warn in the UI |
| ffmpeg licensing for MP3/M4A decode | Optional build arg; document licence; default to WAV/FLAC/AIFF |
