import os
import tempfile

# Must be set before app.main is imported (it creates the data dir at import time)
os.environ.setdefault("MICPROFILER_DATA_DIR", tempfile.mkdtemp(prefix="micprofiler-test-"))
