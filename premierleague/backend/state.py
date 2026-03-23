"""Global mutable state shared across modules."""

import threading
from typing import Optional

import pandas as pd
from sklearn.ensemble import RandomForestClassifier

# ML model + processed data
model: Optional[RandomForestClassifier] = None
matches_rolling: Optional[pd.DataFrame] = None
all_teams: list[str] = []

# Player data
players_df: Optional[pd.DataFrame] = None

# Upcoming fixtures (unplayed matches from current season)
upcoming_fixtures: list[dict] = []

# Rate limiter (set by main.py at startup)
limiter = None

# Live refresh state
refresh_lock = threading.Lock()
refresh_state = {
    "last_refresh": None,
    "last_match_count": 0,
    "last_player_count": 0,
    "is_refreshing": False,
    "last_error": None,
    "next_scheduled": None,
    "auto_enabled": True,
}
