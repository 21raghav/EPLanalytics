"""Data refresh orchestration and background scheduler."""

import threading
import time as _time
from datetime import datetime, timezone

from . import state
from .config import DATA_PATH, REFRESH_INTERVAL
from .model import load_and_prepare_data, train_model
from .scraper import scrape_all_seasons


def refresh_data():
    with state.refresh_lock:
        if state.refresh_state["is_refreshing"]:
            return
        state.refresh_state["is_refreshing"] = True
        state.refresh_state["last_error"] = None

    try:
        print("[refresh] Scraping all seasons...")
        matches = scrape_all_seasons()
        DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
        matches.to_csv(DATA_PATH)

        prepared = load_and_prepare_data()
        train_model(prepared)
        print(f"[refresh] Done — {len(matches)} rows, model retrained ✓")

        with state.refresh_lock:
            state.refresh_state["last_refresh"] = datetime.now(timezone.utc).isoformat()
            state.refresh_state["last_match_count"] = len(matches)
            state.refresh_state["is_refreshing"] = False

    except Exception as e:
        with state.refresh_lock:
            state.refresh_state["is_refreshing"] = False
            state.refresh_state["last_error"] = str(e)
        print(f"[refresh] Error: {e}")


def auto_refresh_loop():
    """Background thread that periodically refreshes data."""
    while True:
        with state.refresh_lock:
            if not state.refresh_state["auto_enabled"]:
                break
            state.refresh_state["next_scheduled"] = datetime.fromtimestamp(
                _time.time() + REFRESH_INTERVAL, tz=timezone.utc
            ).isoformat()
        _time.sleep(REFRESH_INTERVAL)
        with state.refresh_lock:
            if not state.refresh_state["auto_enabled"]:
                break
        print("[auto-refresh] Starting scheduled refresh...")
        refresh_data()
