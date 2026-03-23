import numpy as np
import pandas as pd
from fastapi import APIRouter
from scipy.stats import poisson
from sklearn.metrics import precision_score
from typing import Optional

from .. import state
from ..config import PREDICTORS, ROLLING_NEW

router = APIRouter()


@router.get("/api/predictions")
def get_predictions(season: str = "2025-26"):
    """Get model predictions vs actual results for a season."""
    df = state.matches_rolling[state.matches_rolling["season"] == season].copy()
    if df.empty:
        return {"predictions": [], "accuracy": 0, "precision": 0}

    preds = state.model.predict(df[PREDICTORS])
    df["predicted"] = preds

    accuracy = float((df["predicted"] == df["target"]).mean())
    try:
        prec = float(precision_score(df["target"], df["predicted"]))
    except Exception:
        prec = 0.0

    results = []
    for _, row in df.iterrows():
        results.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "team": row["team"],
            "opponent": row["opponent"],
            "venue": row["venue"],
            "actual_result": row["result"],
            "actual_win": int(row["target"]),
            "predicted_win": int(row["predicted"]),
            "correct": int(row["target"]) == int(row["predicted"]),
            "gf": int(row["gf"]),
            "ga": int(row["ga"]),
            "round": row["round"],
        })

    return {
        "predictions": results,
        "accuracy": round(accuracy, 4),
        "precision": round(prec, 4),
        "total": len(results),
        "correct_count": sum(1 for r in results if r["correct"]),
    }


@router.get("/api/predict")
def predict_match(home_team: str, away_team: str):
    """Predict outcome of a hypothetical match."""
    if home_team not in state.all_teams or away_team not in state.all_teams:
        return {"error": f"Unknown team. Available: {state.all_teams}"}

    df = state.matches_rolling.copy()

    home_data = df[df["team"] == home_team].sort_values("date").iloc[-1:]
    away_data = df[df["team"] == away_team].sort_values("date").iloc[-1:]

    if home_data.empty or away_data.empty:
        return {"error": "Insufficient data for prediction"}

    home_row = home_data.iloc[0].copy()
    away_row = away_data.iloc[0].copy()

    venue_cats = df["venue"].astype("category").cat.categories.tolist()
    opp_cats = df["opponent"].astype("category").cat.categories.tolist()
    home_venue_code = venue_cats.index("Home") if "Home" in venue_cats else 1
    away_venue_code = venue_cats.index("Away") if "Away" in venue_cats else 0

    home_opp_code = opp_cats.index(away_team) if away_team in opp_cats else 0
    away_opp_code = opp_cats.index(home_team) if home_team in opp_cats else 0

    home_features = {
        "venue_code": home_venue_code,
        "opp_code": home_opp_code,
        "hour": 15,
        "day_code": 5,
    }
    away_features = {
        "venue_code": away_venue_code,
        "opp_code": away_opp_code,
        "hour": 15,
        "day_code": 5,
    }

    for col in ROLLING_NEW:
        home_features[col] = float(home_row[col]) if pd.notna(home_row[col]) else 0.0
        away_features[col] = float(away_row[col]) if pd.notna(away_row[col]) else 0.0

    home_pred_df = pd.DataFrame([home_features])
    away_pred_df = pd.DataFrame([away_features])

    home_win_prob = state.model.predict_proba(home_pred_df[PREDICTORS])[0]
    away_win_prob = state.model.predict_proba(away_pred_df[PREDICTORS])[0]

    home_win = float(home_win_prob[1]) if len(home_win_prob) > 1 else 0.0
    away_win = float(away_win_prob[1]) if len(away_win_prob) > 1 else 0.0
    draw = max(0, 1.0 - home_win - away_win)

    total = home_win + away_win + draw
    if total > 0:
        home_win /= total
        away_win /= total
        draw /= total

    return {
        "home_team": home_team,
        "away_team": away_team,
        "home_win": round(home_win, 3),
        "away_win": round(away_win, 3),
        "draw": round(draw, 3),
        "home_form": {
            "avg_gf": round(float(home_row["gf_rolling"]), 2) if pd.notna(home_row["gf_rolling"]) else None,
            "avg_ga": round(float(home_row["ga_rolling"]), 2) if pd.notna(home_row["ga_rolling"]) else None,
            "avg_xg": round(float(home_row["xg_rolling"]), 2) if pd.notna(home_row["xg_rolling"]) else None,
        },
        "away_form": {
            "avg_gf": round(float(away_row["gf_rolling"]), 2) if pd.notna(away_row["gf_rolling"]) else None,
            "avg_ga": round(float(away_row["ga_rolling"]), 2) if pd.notna(away_row["ga_rolling"]) else None,
            "avg_xg": round(float(away_row["xg_rolling"]), 2) if pd.notna(away_row["xg_rolling"]) else None,
        },
    }


@router.get("/api/predict_score")
def predict_score(home_team: str, away_team: str):
    """Poisson model to predict scoreline probabilities."""
    if home_team not in state.all_teams or away_team not in state.all_teams:
        return {"error": f"Unknown team. Available: {state.all_teams}"}

    df = state.matches_rolling.copy()

    home_matches = df[(df["team"] == home_team) & (df["venue"] == "Home")].tail(10)
    away_matches = df[(df["team"] == away_team) & (df["venue"] == "Away")].tail(10)

    if home_matches.empty or away_matches.empty:
        return {"error": "Insufficient data for score prediction"}

    league_avg_home_gf = df[df["venue"] == "Home"]["gf"].mean()
    league_avg_away_gf = df[df["venue"] == "Away"]["gf"].mean()

    home_attack = home_matches["gf"].mean() / max(league_avg_home_gf, 0.01)
    home_defense = home_matches["ga"].mean() / max(league_avg_away_gf, 0.01)
    away_attack = away_matches["gf"].mean() / max(league_avg_away_gf, 0.01)
    away_defense = away_matches["ga"].mean() / max(league_avg_home_gf, 0.01)

    home_expected = max(home_attack * away_defense * league_avg_home_gf, 0.1)
    away_expected = max(away_attack * home_defense * league_avg_away_gf, 0.1)

    max_goals = 6
    score_matrix = []
    home_win_prob = 0.0
    away_win_prob = 0.0
    draw_prob = 0.0

    for h in range(max_goals):
        for a in range(max_goals):
            prob = poisson.pmf(h, home_expected) * poisson.pmf(a, away_expected)
            score_matrix.append({
                "home_goals": h,
                "away_goals": a,
                "probability": round(float(prob), 4),
            })
            if h > a:
                home_win_prob += prob
            elif h < a:
                away_win_prob += prob
            else:
                draw_prob += prob

    score_matrix.sort(key=lambda x: -x["probability"])
    top_scores = score_matrix[:8]

    return {
        "home_team": home_team,
        "away_team": away_team,
        "home_expected_goals": round(float(home_expected), 2),
        "away_expected_goals": round(float(away_expected), 2),
        "home_win_prob": round(float(home_win_prob), 3),
        "away_win_prob": round(float(away_win_prob), 3),
        "draw_prob": round(float(draw_prob), 3),
        "top_scorelines": top_scores,
    }
