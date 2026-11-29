IMAGE ?= OWNER/mic-profiler
TAG   ?= dev
VENV  := backend/.venv

.PHONY: help setup lint test web-test run-api run-web docker-build docker-run docker-smoke \
	    docker-push compose-up compose-down sidecar desktop

help:           ## Show targets
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | sed 's/:.*##/\t/'

setup:          ## Create venv and install backend deps
	python3 -m venv $(VENV)
	$(VENV)/bin/pip install -r backend/requirements-dev.txt

lint:           ## Lint backend
	cd backend && .venv/bin/ruff check .

test:           ## Run backend tests
	cd backend && .venv/bin/pytest -q

web-test:       ## Lint, test and build the frontend
	cd web && npm ci && npm run lint --if-present && CI=true npm test --if-present && npm run build

run-api:        ## Run API with hot reload on :8000
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000

run-web:        ## Run Vite dev server on :5173
	cd web && npm run dev

docker-build:   ## Build the image (IMAGE, TAG)
	docker build -f docker/Dockerfile -t $(IMAGE):$(TAG) .

docker-run:     ## Run the image on :8000
	docker run --rm -p 8000:8000 -v micprofiler-data:/data $(IMAGE):$(TAG)

docker-smoke:   ## Smoke-test the built image
	scripts/smoke-test.sh $(IMAGE):$(TAG)

docker-push:    ## Multi-arch build and push (needs docker login + buildx)
	docker buildx build --platform linux/amd64,linux/arm64 \
	    -f docker/Dockerfile -t $(IMAGE):$(TAG) --push .

compose-up:     ## Start with Docker Compose
	docker compose up -d --build

compose-down:   ## Stop Docker Compose
	docker compose down

sidecar:        ## Freeze Python server for desktop (run web build first)
	bash scripts/build-sidecar.sh

desktop:        ## Package desktop app for this OS
	cd desktop/electron && npm install && npm run dist
