from typing import Optional

import pandas as pd
from fastapi import APIRouter

from .. import state

router = APIRouter()


@router.get("/api/upcoming")
def get_upcoming():
    return {"fixtures": state.upcoming_fixtures}


@router.get("/api/matches")
def get_matches(team: Optional[str] = None, season: Optional[str] = None, limit: int = 50):
    limit = min(limit, 500)
    df = state.matches_rolling.copy()
    if team:
        df = df[df["team"] == team]
    if season:
        df = df[df["season"] == season]

    df = df.sort_values("date", ascending=False).head(limit)

    results = []
    for _, row in df.iterrows():
        results.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "team": row["team"],
            "opponent": row["opponent"],
            "venue": row["venue"],
            "result": row["result"],
            "gf": int(row["gf"]),
            "ga": int(row["ga"]),
            "xg": round(float(row["xg"]), 2) if pd.notna(row["xg"]) else None,
            "season": row["season"],
            "round": row["round"],
        })

    return {"matches": results}


@router.get("/api/standings")
def get_standings(season: str = "2025-26"):
    df = state.matches_rolling[state.matches_rolling["season"] == season].copy()
    if df.empty:
        return {"standings": [], "season": season}

    teams_stats = []
    for team_name, group in df.groupby("team"):
        wins = (group["result"] == "W").sum()
        draws = (group["result"] == "D").sum()
        losses = (group["result"] == "L").sum()
        gf = int(group["gf"].sum())
        ga = int(group["ga"].sum())
        points = wins * 3 + draws
        teams_stats.append({
            "team": team_name,
            "played": len(group),
            "wins": int(wins),
            "draws": int(draws),
            "losses": int(losses),
            "gf": gf,
            "ga": ga,
            "gd": gf - ga,
            "points": int(points),
            "xg": round(float(group["xg"].sum()), 1),
            "xa": round(float(group["xa"].sum()), 1),
        })

    teams_stats.sort(key=lambda x: (-x["points"], -x["gd"], -x["gf"]))
    for i, t in enumerate(teams_stats):
        t["position"] = i + 1

    return {"standings": teams_stats, "season": season}


@router.get("/api/standings_with_form")
def get_standings_with_form(season: str = "2025-26"):
    df = state.matches_rolling[state.matches_rolling["season"] == season].copy()
    if df.empty:
        return {"standings": [], "season": season}

    teams_stats = []
    for team_name, group in df.groupby("team"):
        group_sorted = group.sort_values("date")
        wins = (group["result"] == "W").sum()
        draws = (group["result"] == "D").sum()
        losses = (group["result"] == "L").sum()
        gf = int(group["gf"].sum())
        ga = int(group["ga"].sum())
        points = wins * 3 + draws
        last5 = group_sorted.tail(5)["result"].tolist()

        teams_stats.append({
            "team": team_name,
            "played": len(group),
            "wins": int(wins),
            "draws": int(draws),
            "losses": int(losses),
            "gf": gf,
            "ga": ga,
            "gd": gf - ga,
            "points": int(points),
            "xg": round(float(group["xg"].sum()), 1),
            "xa": round(float(group["xa"].sum()), 1),
            "form": last5,
        })

    teams_stats.sort(key=lambda x: (-x["points"], -x["gd"], -x["gf"]))
    for i, t in enumerate(teams_stats):
        t["position"] = i + 1

    return {"standings": teams_stats, "season": season}


@router.get("/api/gameweek")
def get_gameweek(season: str = "2025-26", gw_round: str = ""):
    df = state.matches_rolling[state.matches_rolling["season"] == season].copy()
    if df.empty:
        return {"matches": [], "rounds": [], "season": season}

    available_rounds = sorted(
        df["round"].unique().tolist(),
        key=lambda r: int(r.replace("Gameweek ", "").replace("Matchweek ", ""))
        if r.startswith(("Gameweek ", "Matchweek ")) else 0,
    )

    if not gw_round and available_rounds:
        gw_round = available_rounds[-1]

    gw_matches = df[df["round"] == gw_round].sort_values("date")
    home_matches = gw_matches[gw_matches["venue"] == "Home"]

    matches_out = []
    for _, row in home_matches.iterrows():
        xg_val = float(row["xg"]) if pd.notna(row["xg"]) else None
        matches_out.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "home_team": row["team"],
            "away_team": row["opponent"],
            "home_gf": int(row["gf"]),
            "away_gf": int(row["ga"]),
            "home_xg": round(xg_val, 2) if xg_val is not None else None,
            "result": row["result"],
            "round": row["round"],
        })

    return {
        "matches": matches_out,
        "rounds": available_rounds,
        "current_round": gw_round,
        "season": season,
    }
