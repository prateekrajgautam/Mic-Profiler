#!/usr/bin/env bash
# Start the image with production-like hardening and check /api/health.
# Usage: scripts/smoke-test.sh mic-profiler:dev
set -euo pipefail

IMAGE="${1:?usage: smoke-test.sh IMAGE[:TAG]}"
NAME="mp-smoke-$$"

cleanup() {
  code=$?
  if [ "$code" -ne 0 ]; then docker logs "$NAME" 2>&1 | tail -n 40 || true; fi
  docker rm -f "$NAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run -d --name "$NAME" \
  --read-only --tmpfs /tmp \
  --cap-drop ALL --security-opt no-new-privileges:true \
  "$IMAGE" >/dev/null

for _ in $(seq 1 40); do
  if docker exec "$NAME" curl -fsS http://127.0.0.1:8000/api/health >/dev/null 2>&1; then
    echo "smoke test OK: $IMAGE"
    exit 0
  fi
  sleep 1
done

echo "smoke test FAILED: $IMAGE" >&2
exit 1
