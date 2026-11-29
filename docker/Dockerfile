# syntax=docker/dockerfile:1.7

# ---------- Stage 1: build the React frontend ----------
FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json web/.npmrc ./
RUN npm ci
COPY web/ ./
RUN npm run build            # -> /web/dist

# ---------- Stage 2: Python runtime ----------
FROM python:3.12-slim AS runtime

# WITH_FFMPEG=0 builds a smaller image that accepts WAV/FLAC/AIFF only
ARG WITH_FFMPEG=1
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MICPROFILER_HOST=0.0.0.0 \
    MICPROFILER_PORT=8000 \
    MICPROFILER_DATA_DIR=/data \
    MICPROFILER_STATIC_DIR=/app/static

RUN apt-get update \
 && apt-get install -y --no-install-recommends libsndfile1 tini curl \
 && if [ "$WITH_FFMPEG" = "1" ]; then apt-get install -y --no-install-recommends ffmpeg; fi \
 && rm -rf /var/lib/apt/lists/*

RUN useradd --system --uid 10001 --create-home micprofiler \
 && mkdir -p /data && chown micprofiler:micprofiler /data

WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install -r requirements.txt

COPY backend/app  ./app
COPY backend/core ./core
COPY --from=web /web/dist ./static

USER micprofiler
VOLUME ["/data"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8000/api/health || exit 1

ENTRYPOINT ["tini", "--"]
CMD ["python", "-m", "app.server"]
