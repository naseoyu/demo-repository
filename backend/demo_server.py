"""Single process deployment of the existing BE1 compute + BE2 API."""
import os
import hmac
from pathlib import Path

# Deployments use ephemeral local storage; a single worker shares the database.
data = Path(os.environ.get("DEMO_DATA_DIR", "/tmp/naseoyu-demo"))
data.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("BE2_DATABASE_URL", f"sqlite:///{data / 'be2.db'}")
os.environ.setdefault("BE1_INTAKE_DIR", str(data / "intake"))
os.environ.setdefault("BE2_AGENT_FACTORY", "be1_agent.integrations.be2_adapter:TeamAgent")
os.environ.setdefault("BE2_AGENT_REVISION", "be1-confirmed-v1")
os.environ.setdefault("BE2_INLINE_WORKER", "true")
os.environ.setdefault("LLM_MODE", "auto")

from fastapi.responses import JSONResponse
from be2_backend.config import Settings
from be2_backend.db import Database
from be2_backend.api import create_app

secret = os.getenv("DEMO_API_TOKEN", "")
if os.getenv("RENDER") and len(secret) < 24:
    raise RuntimeError("Set DEMO_API_TOKEN to a random secret of at least 24 characters.")

settings = Settings()
database = Database(settings.database_url)
database.migrate()
inner = create_app(settings, database)


class DemoTokenGuard:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and secret and scope["path"] != "/health":
            headers = dict(scope["headers"])
            provided = headers.get(b"x-demo-api-token", b"")
            if not hmac.compare_digest(provided, secret.encode()):
                return await JSONResponse({"error": "Demo API authentication required."}, status_code=403)(scope, receive, send)
        return await self.app(scope, receive, send)


app = DemoTokenGuard(inner)
