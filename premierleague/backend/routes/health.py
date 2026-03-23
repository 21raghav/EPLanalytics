import threading
from datetime import datetime, timezone

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from .. import state
from ..refresh import refresh_data

router = APIRouter()

# Minimum seconds between manual refresh triggers (per server, not per IP)
_REFRESH_COOLDOWN = 300  # 5 minutes
_last_trigger_time: float = 0.0
_trigger_lock = threading.Lock()


@router.get("/api/health")
def health(request: Request):
    return {
        "status": "ok",
        "model_loaded": state.model is not None,
        "last_refresh": state.refresh_state["last_refresh"],
        "match_count": state.refresh_state["last_match_count"],
        "player_count": state.refresh_state["last_player_count"],
    }


@router.get("/api/refresh/status")
def refresh_status(request: Request):
    with state.refresh_lock:
        return {**state.refresh_state}


@router.post("/api/refresh/trigger")
def refresh_trigger(request: Request):
    global _last_trigger_time
    import time

    with _trigger_lock:
        now = time.monotonic()
        elapsed = now - _last_trigger_time
        if elapsed < _REFRESH_COOLDOWN:
            wait = int(_REFRESH_COOLDOWN - elapsed)
            return JSONResponse(
                status_code=429,
                content={"status": "cooldown", "retry_after_seconds": wait},
                headers={"Retry-After": str(wait)},
            )
        with state.refresh_lock:
            if state.refresh_state["is_refreshing"]:
                return {"status": "already_running"}
        _last_trigger_time = now

    threading.Thread(target=refresh_data, daemon=True).start()
    return {"status": "started"}
