"""Run the browser proxy and the guarded API together in one Render instance."""
import os
import signal
import subprocess
import sys
import time
from urllib.request import urlopen

children = []
stopping = False

def stop(_sig=None, _frame=None):
    global stopping
    stopping = True
    for child in reversed(children):
        if child.poll() is None:
            child.terminate()

signal.signal(signal.SIGTERM, stop)
signal.signal(signal.SIGINT, stop)

try:
    be_env = dict(os.environ, PORT="8010")
    children.append(subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "demo_server:app", "--host", "127.0.0.1",
         "--port", "8010", "--workers", "1"], env=be_env, cwd="/app"))
    # Wait for the actual API and database before starting the public proxy.
    for _ in range(120):
        if stopping:
            break
        if children[0].poll() is not None:
            raise RuntimeError("Backend exited during startup.")
        try:
            with urlopen("http://127.0.0.1:8010/health", timeout=1) as response:
                if response.status == 200:
                    break
        except OSError:
            pass
        time.sleep(0.5)
    else:
        raise RuntimeError("Backend health check timed out.")
    if not stopping:
        ui_env = dict(os.environ, BE_API_BASE="http://127.0.0.1:8010",
                      PORT=os.getenv("PORT", "10000"), NODE_ENV="production",
                      NODE_OPTIONS="--max-old-space-size=192")
        children.append(subprocess.Popen(["node", "/app/server.ts"], env=ui_env, cwd="/app"))
        while not stopping:
            if any(child.poll() is not None for child in children):
                raise RuntimeError("A demo process exited.")
            time.sleep(0.5)
finally:
    stop()
    for child in reversed(children):
        try:
            child.wait(timeout=10)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait()
