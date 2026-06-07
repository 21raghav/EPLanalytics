"""Global mutable state shared across modules."""

import threading
from typing import Optional

import pandas as pd
from sklearn.ensemble import RandomForestClassifier

model: Optional[RandomForestClassifier] = None
matches_rolling: Optional[pd.DataFrame] = None
all_teams: list[str] = []

limiter = None

refresh_lock = threading.Lock()
refresh_state = {
    "last_refresh": None,
    "last_match_count": 0,
    "is_refreshing": False,
    "last_error": None,
    "next_scheduled": None,
    "auto_enabled": True,
}
