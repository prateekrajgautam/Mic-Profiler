"""Mic Profiler API. Serves the built frontend (SPA) when a static dir exists."""
import os
import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

VERSION = os.getenv("MICPROFILER_VERSION", "0.1.0")


def _static_dir() -> Path | None:
    env = os.getenv("MICPROFILER_STATIC_DIR")
    if env:
        return Path(env)
    if getattr(sys, "frozen", False):  # PyInstaller bundle
        return Path(getattr(sys, "_MEIPASS", ".")) / "static"
    return None


def _data_dir() -> Path:
    p = Path(os.getenv("MICPROFILER_DATA_DIR", "./data"))
    (p / "tmp").mkdir(parents=True, exist_ok=True)
    return p


app = FastAPI(title="Mic Profiler", version=VERSION)
DATA_DIR = _data_dir()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/version")
def version() -> dict:
    return {"version": VERSION}


# TODO routers: sessions, signal, analysis, profiles, eq, export, render
# from app.routers import sessions, signal, ...; app.include_router(...)

_static = _static_dir()
if _static and _static.is_dir():
    app.mount("/assets", StaticFiles(directory=_static / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        candidate = (_static / path).resolve()
        if path and candidate.is_file() and _static.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(_static / "index.html")
