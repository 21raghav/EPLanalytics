from pathlib import Path

DATA_PATH = Path(__file__).parent.parent / "data" / "matches.csv"

ROLLING_COLS = ["gf", "ga", "xg", "xa", "xgc", "threat", "creativity", "saves"]
ROLLING_NEW = [f"{c}_rolling" for c in ROLLING_COLS]
PREDICTORS = ["venue_code", "opp_code", "hour", "day_code"] + ROLLING_NEW
TRAIN_CUTOFF = "2024-07-01"

FPL_BASE = "https://raw.githubusercontent.com/vaastav/Fantasy-Premier-League/master/data"
SEASONS = ["2019-20", "2020-21", "2021-22", "2022-23", "2023-24", "2024-25", "2025-26"]
REFRESH_INTERVAL = 2 * 60 * 60
