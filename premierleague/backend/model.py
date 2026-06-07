"""ML model training and data preparation."""

import pandas as pd
from sklearn.ensemble import RandomForestClassifier

from . import state
from .config import DATA_PATH, ROLLING_COLS, ROLLING_NEW, PREDICTORS, TRAIN_CUTOFF


def load_and_prepare_data() -> pd.DataFrame:
    matches = pd.read_csv(DATA_PATH, index_col=0)
    matches["date"] = pd.to_datetime(matches["date"])
    matches["target"] = (matches["result"] == "W").astype("int")
    matches["venue_code"] = matches["venue"].astype("category").cat.codes
    matches["opp_code"] = matches["opponent"].astype("category").cat.codes
    matches["hour"] = matches["time"].str.replace(":.+", "", regex=True).astype("int")
    matches["day_code"] = matches["date"].dt.dayofweek
    return matches


def rolling_averages(group: pd.DataFrame) -> pd.DataFrame:
    group = group.sort_values("date")
    rolling_stats = group[ROLLING_COLS].rolling(3, closed="left").mean()
    group[ROLLING_NEW] = rolling_stats
    group = group.dropna(subset=ROLLING_NEW)
    return group


def train_model(matches: pd.DataFrame):
    groups = []
    for _team, group in matches.groupby("team"):
        groups.append(rolling_averages(group))
    mr = pd.concat(groups, ignore_index=True)

    state.matches_rolling = mr
    state.all_teams = sorted(mr["team"].dropna().unique().tolist())

    train = mr[mr["date"] < TRAIN_CUTOFF]
    state.model = RandomForestClassifier(n_estimators=50, min_samples_split=10, random_state=1)
    state.model.fit(train[PREDICTORS], train["target"])
