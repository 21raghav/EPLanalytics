import numpy as np
import pandas as pd
from fastapi import APIRouter
from typing import Optional

from .. import state
from ..players import aggregate_player_stats, compute_position_rating

router = APIRouter()


@router.get("/api/players")
def get_players(team: Optional[str] = None, position: Optional[str] = None, sort_by: str = "rating", limit: int = 50):
    limit = min(limit, 200)
    if state.players_df is None:
        return {"players": [], "error": "Player data not loaded"}

    df = state.players_df.copy()
    if team:
        df = df[df["team"] == team]
    if position:
        df = df[df["position"] == position]

    agg = aggregate_player_stats(df)
    agg = agg[agg["minutes"] >= 270]
    agg["rating"] = agg.apply(compute_position_rating, axis=1)

    sort_map = {
        "rating": "rating",
        "goals": "goals",
        "assists": "assists",
        "points": "total_points",
        "minutes": "minutes",
        "xg": "xg",
        "xa": "xa",
        "clean_sheets": "clean_sheets",
        "saves": "saves",
        "tackles": "tackles",
    }
    sort_col = sort_map.get(sort_by, "rating")
    agg = agg.sort_values(sort_col, ascending=False).head(limit)

    players_out = []
    for _, row in agg.iterrows():
        players_out.append({
            "name": row["name"],
            "position": row["position"],
            "team": row["team"],
            "appearances": int(row["appearances"]),
            "minutes": int(row["minutes"]),
            "goals": int(row["goals"]),
            "assists": int(row["assists"]),
            "clean_sheets": int(row["clean_sheets"]),
            "goals_conceded": int(row["goals_conceded"]),
            "saves": int(row["saves"]),
            "yellow_cards": int(row["yellow_cards"]),
            "red_cards": int(row["red_cards"]),
            "total_points": int(row["total_points"]),
            "xg": round(float(row["xg"]), 2),
            "xa": round(float(row["xa"]), 2),
            "xgi": round(float(row["xgi"]), 2),
            "xgc": round(float(row["xgc"]), 2),
            "creativity": round(float(row["creativity"]), 1),
            "threat": round(float(row["threat"]), 1),
            "influence": round(float(row["influence"]), 1),
            "ict_index": round(float(row["ict_index"]), 1),
            "tackles": int(row["tackles"]),
            "recoveries": int(row["recoveries"]),
            "clearances": int(row["clearances"]),
            "goals_per90": float(row["goals_per90"]),
            "assists_per90": float(row["assists_per90"]),
            "xg_per90": float(row["xg_per90"]),
            "saves_per90": float(row["saves_per90"]),
            "tackles_per90": float(row["tackles_per90"]),
            "rating": float(row["rating"]),
        })

    return {"players": players_out, "total": len(players_out)}


@router.get("/api/players/top_by_position")
def get_top_by_position(limit: int = 5):
    limit = min(limit, 20)
    if state.players_df is None:
        return {"positions": {}}

    agg = aggregate_player_stats(state.players_df)
    agg = agg[agg["minutes"] >= 270]
    agg["rating"] = agg.apply(compute_position_rating, axis=1)

    result = {}
    for pos in ["GK", "DEF", "MID", "FWD"]:
        pos_df = agg[agg["position"] == pos].sort_values("rating", ascending=False).head(limit)
        players = []
        for _, row in pos_df.iterrows():
            player = {
                "name": row["name"],
                "team": row["team"],
                "minutes": int(row["minutes"]),
                "rating": float(row["rating"]),
            }
            if pos == "GK":
                player.update({
                    "saves": int(row["saves"]),
                    "clean_sheets": int(row["clean_sheets"]),
                    "goals_conceded": int(row["goals_conceded"]),
                    "saves_per90": float(row["saves_per90"]),
                })
            elif pos == "DEF":
                player.update({
                    "clean_sheets": int(row["clean_sheets"]),
                    "tackles": int(row["tackles"]),
                    "clearances": int(row["clearances"]),
                    "goals": int(row["goals"]),
                    "assists": int(row["assists"]),
                })
            elif pos == "MID":
                player.update({
                    "goals": int(row["goals"]),
                    "assists": int(row["assists"]),
                    "xg": round(float(row["xg"]), 2),
                    "xa": round(float(row["xa"]), 2),
                    "creativity": round(float(row["creativity"]), 1),
                })
            else:
                player.update({
                    "goals": int(row["goals"]),
                    "assists": int(row["assists"]),
                    "xg": round(float(row["xg"]), 2),
                    "goals_per90": float(row["goals_per90"]),
                    "threat": round(float(row["threat"]), 1),
                })
            players.append(player)
        result[pos] = players

    return {"positions": result}


@router.get("/api/players/team_overview")
def get_team_player_overview(team: str):
    if state.players_df is None:
        return {"players": [], "standouts": []}

    df = state.players_df[state.players_df["team"] == team]
    if df.empty:
        return {"players": [], "standouts": [], "error": f"No players found for {team}"}

    agg = aggregate_player_stats(df)
    agg = agg[agg["minutes"] >= 90]
    agg["rating"] = agg.apply(compute_position_rating, axis=1)
    agg = agg.sort_values("rating", ascending=False)

    standout_names = set()
    for pos in agg["position"].unique():
        pos_players = agg[agg["position"] == pos]
        if not pos_players.empty:
            standout_names.add(pos_players.iloc[0]["name"])

    if not agg.empty:
        top_scorer = agg.sort_values("goals", ascending=False).iloc[0]
        if top_scorer["goals"] > 0:
            standout_names.add(top_scorer["name"])
        top_assister = agg.sort_values("assists", ascending=False).iloc[0]
        if top_assister["assists"] > 0:
            standout_names.add(top_assister["name"])
        top_points = agg.sort_values("total_points", ascending=False).iloc[0]
        standout_names.add(top_points["name"])

    players_out = []
    for _, row in agg.iterrows():
        players_out.append({
            "name": row["name"],
            "position": row["position"],
            "team": row["team"],
            "appearances": int(row["appearances"]),
            "minutes": int(row["minutes"]),
            "goals": int(row["goals"]),
            "assists": int(row["assists"]),
            "clean_sheets": int(row["clean_sheets"]),
            "saves": int(row["saves"]),
            "total_points": int(row["total_points"]),
            "xg": round(float(row["xg"]), 2),
            "xa": round(float(row["xa"]), 2),
            "creativity": round(float(row["creativity"]), 1),
            "threat": round(float(row["threat"]), 1),
            "influence": round(float(row["influence"]), 1),
            "tackles": int(row["tackles"]),
            "recoveries": int(row["recoveries"]),
            "clearances": int(row["clearances"]),
            "rating": float(row["rating"]),
            "is_standout": row["name"] in standout_names,
        })

    standouts = [p for p in players_out if p["is_standout"]]

    return {
        "team": team,
        "players": players_out,
        "standouts": standouts,
        "total": len(players_out),
    }


@router.get("/api/player/{player_name}")
def get_player_detail(player_name: str):
    if state.players_df is None:
        return {"error": "Player data not loaded"}

    df = state.players_df[state.players_df["name"] == player_name].sort_values("GW")
    if df.empty:
        return {"error": f"Player '{player_name}' not found"}

    info = df.iloc[0]

    gameweeks = []
    for _, row in df.iterrows():
        gameweeks.append({
            "gw": int(row["GW"]),
            "opponent": int(row["opponent_team"]),
            "was_home": bool(row["was_home"]),
            "minutes": int(row["minutes"]),
            "goals": int(row["goals_scored"]),
            "assists": int(row["assists"]),
            "clean_sheets": int(row["clean_sheets"]),
            "saves": int(row["saves"]),
            "goals_conceded": int(row["goals_conceded"]),
            "xg": round(float(row["expected_goals"]), 2),
            "xa": round(float(row["expected_assists"]), 2),
            "total_points": int(row["total_points"]),
            "bonus": int(row["bonus"]),
            "influence": round(float(row["influence"]), 1),
            "creativity": round(float(row["creativity"]), 1),
            "threat": round(float(row["threat"]), 1),
            "yellow_cards": int(row["yellow_cards"]),
            "red_cards": int(row["red_cards"]),
        })

    totals = df[["goals_scored", "assists", "clean_sheets", "saves", "minutes",
                 "total_points", "expected_goals", "expected_assists", "bonus",
                 "yellow_cards", "red_cards", "tackles", "recoveries"]].sum()

    return {
        "name": player_name,
        "position": str(info["position"]),
        "team": str(info["team"]),
        "gameweeks": gameweeks,
        "season_totals": {
            "goals": int(totals["goals_scored"]),
            "assists": int(totals["assists"]),
            "clean_sheets": int(totals["clean_sheets"]),
            "saves": int(totals["saves"]),
            "minutes": int(totals["minutes"]),
            "total_points": int(totals["total_points"]),
            "xg": round(float(totals["expected_goals"]), 2),
            "xa": round(float(totals["expected_assists"]), 2),
            "bonus": int(totals["bonus"]),
            "yellow_cards": int(totals["yellow_cards"]),
            "red_cards": int(totals["red_cards"]),
            "appearances": len(df[df["minutes"] > 0]),
        },
    }
