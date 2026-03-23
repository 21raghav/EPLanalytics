from pathlib import Path

DATA_PATH = Path(__file__).parent.parent / "data" / "matches.csv"

ROLLING_COLS = ["gf", "ga", "xg", "xa", "xgc", "threat", "creativity", "saves"]
ROLLING_NEW = [f"{c}_rolling" for c in ROLLING_COLS]
PREDICTORS = ["venue_code", "opp_code", "hour", "day_code"] + ROLLING_NEW
TRAIN_CUTOFF = "2024-07-01"

FPL_BASE = "https://raw.githubusercontent.com/vaastav/Fantasy-Premier-League/master/data"
PLAYER_SEASON = "2025-26"
SEASONS = ["2019-20", "2020-21", "2021-22", "2022-23", "2023-24", "2024-25", "2025-26"]
REFRESH_INTERVAL = 2 * 60 * 60  # check every 2 hours

POSITION_WEIGHTS = {
    "GK": {"saves": 3, "clean_sheets": 5, "penalties_saved": 8, "minutes": 0.01,
            "expected_goals_conceded": -1, "goals_conceded": -1},
    "DEF": {"clean_sheets": 4, "tackles": 2, "clearances_blocks_interceptions": 1.5,
            "recoveries": 1, "goals_scored": 6, "assists": 4, "expected_goals_conceded": -0.5,
            "creativity": 0.05, "minutes": 0.01},
    "MID": {"goals_scored": 5, "assists": 4, "expected_goals": 3, "expected_assists": 3,
            "creativity": 0.1, "threat": 0.08, "ict_index": 0.3, "minutes": 0.01},
    "FWD": {"goals_scored": 5, "assists": 3, "expected_goals": 3, "threat": 0.1,
            "ict_index": 0.2, "minutes": 0.01},
}
