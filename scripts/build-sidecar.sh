#!/usr/bin/env bash
# Freeze the FastAPI server (+ built frontend) into dist-sidecar/micprofiler-server/
# Run on each target OS: PyInstaller does not cross-compile.
# Prereq: web/dist exists  ->  (cd web && npm ci && npm run build)
set -euo pipefail
cd "$(dirname "$0")/.."

[ -d web/dist ] || { echo "web/dist missing: build the frontend first" >&2; exit 1; }

# PyInstaller --add-data separator: ';' on Windows, ':' elsewhere.
# Use an absolute source path: relative paths resolve against --specpath, not the cwd.
SEP=":"
ROOT="$(pwd)"
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) SEP=";"; ROOT="$(pwd -W)" ;; esac

python -m pip install --upgrade pip pyinstaller -r backend/requirements.txt

rm -rf dist-sidecar build-sidecar
pyinstaller backend/app/server.py \
  --name micprofiler-server \
  --noconfirm --onedir \
  --paths backend \
  --distpath dist-sidecar \
  --workpath build-sidecar \
  --specpath build-sidecar \
  --add-data "${ROOT}/web/dist${SEP}static" \
  --hidden-import soundfile \
  --collect-all _soundfile_data \
  --collect-submodules scipy \
  --collect-submodules uvicorn \
  --hidden-import app.main

# Smoke test the frozen binary
EXE="dist-sidecar/micprofiler-server/micprofiler-server"
[ -f "$EXE.exe" ] && EXE="$EXE.exe"
"$EXE" --port 18765 --data-dir "$(mktemp -d)" &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:18765/api/health >/dev/null 2>&1; then
    echo "sidecar OK"; exit 0
  fi
  sleep 0.5
done
echo "sidecar failed health check" >&2; exit 1
