"""Entry point for Docker (`python -m app.server`) and the frozen desktop sidecar."""
import argparse
import os

import uvicorn


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--host", default=os.getenv("MICPROFILER_HOST", "127.0.0.1"))
    p.add_argument("--port", type=int, default=int(os.getenv("MICPROFILER_PORT", "8000")))
    p.add_argument("--data-dir", default=None)
    a = p.parse_args()
    if a.data_dir:
        os.environ["MICPROFILER_DATA_DIR"] = a.data_dir
    # Import after env is set so main.py picks up the data dir
    from app.main import app

    uvicorn.run(app, host=a.host, port=a.port,
                log_level=os.getenv("MICPROFILER_LOG_LEVEL", "info"))


if __name__ == "__main__":
    main()
