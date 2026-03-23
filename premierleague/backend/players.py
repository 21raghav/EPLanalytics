"""Player aggregation and position-specific rating."""

import numpy as np
import pandas as pd

from .config import POSITION_WEIGHTS


def aggregate_player_stats(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate gameweek-level data to season totals per player."""
    agg = df.groupby(["name", "position", "team"]).agg(
        appearances=("starts", "sum"),
        minutes=("minutes", "sum"),
        goals=("goals_scored", "sum"),
        assists=("assists", "sum"),
        clean_sheets=("clean_sheets", "sum"),
        goals_conceded=("goals_conceded", "sum"),
        saves=("saves", "sum"),
        penalties_saved=("penalties_saved", "sum"),
        yellow_cards=("yellow_cards", "sum"),
        red_cards=("red_cards", "sum"),
        bonus=("bonus", "sum"),
        total_points=("total_points", "sum"),
        influence=("influence", "sum"),
        creativity=("creativity", "sum"),
        threat=("threat", "sum"),
        ict_index=("ict_index", "sum"),
        xg=("expected_goals", "sum"),
        xa=("expected_assists", "sum"),
        xgi=("expected_goal_involvements", "sum"),
        xgc=("expected_goals_conceded", "sum"),
        tackles=("tackles", "sum"),
        recoveries=("recoveries", "sum"),
        clearances=("clearances_blocks_interceptions", "sum"),
        gw_count=("GW", "count"),
    ).reset_index()

    agg["mins_90"] = agg["minutes"] / 90
    for col in ["goals", "assists", "xg", "xa", "tackles", "recoveries", "clearances", "saves"]:
        agg[f"{col}_per90"] = (agg[col] / agg["mins_90"]).replace([np.inf, -np.inf], 0).fillna(0).round(2)

    return agg


def compute_position_rating(row: pd.Series) -> float:
    """Compute a position-specific rating for a player."""
    pos = row["position"]
    weights = POSITION_WEIGHTS.get(pos, {})
    rating = 0.0
    for stat, w in weights.items():
        val = row.get(stat, 0)
        if pd.isna(val):
            val = 0
        rating += float(val) * w
    return round(rating, 1)
