import os
import threading
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from . import state
from .config import DATA_PATH, REFRESH_INTERVAL
from .model import load_and_prepare_data, train_model
from .refresh import refresh_data, auto_refresh_loop
from .scraper import load_player_data, load_upcoming_fixtures
from .routes import all_routers

# ---------------------------------------------------------------------------
# Rate limiter (shared across the app, attached via state)
# ---------------------------------------------------------------------------
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])
state.limiter = limiter

_ENV = os.getenv("APP_ENV", "development")
_ALLOWED_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")]
_ALLOWED_HOSTS = [h.strip() for h in os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")]

app = FastAPI(
    title="Premier League Predictions API",
    # Disable interactive docs in production
    docs_url=None if _ENV == "production" else "/docs",
    redoc_url=None if _ENV == "production" else "/redoc",
    openapi_url=None if _ENV == "production" else "/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=_ALLOWED_HOSTS + ["*"] if _ENV == "development" else _ALLOWED_HOSTS,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

for router in all_routers:
    app.include_router(router)


@app.on_event("startup")
def startup():
    if not DATA_PATH.exists():
        print("[startup] No data CSV found — scraping from GitHub...")
        refresh_data()
    else:
        matches = load_and_prepare_data()
        train_model(matches)
        load_player_data()
        load_upcoming_fixtures()
        with state.refresh_lock:
            state.refresh_state["last_refresh"] = datetime.now(timezone.utc).isoformat()
            state.refresh_state["last_match_count"] = len(matches)
            state.refresh_state["last_player_count"] = len(state.players_df) if state.players_df is not None else 0

    t = threading.Thread(target=auto_refresh_loop, daemon=True)
    t.start()
    print(f"[startup] Auto-refresh scheduled every {REFRESH_INTERVAL // 3600}h")
