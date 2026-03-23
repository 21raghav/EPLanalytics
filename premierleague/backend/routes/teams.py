import pandas as pd
from fastapi import APIRouter

from .. import state

router = APIRouter()


@router.get("/api/teams")
def get_teams():
    return {"teams": state.all_teams}


@router.get("/api/team/{team_name}/form")
def get_team_form(team_name: str, n: int = 10):
    n = min(n, 50)
    df = state.matches_rolling[state.matches_rolling["team"] == team_name].sort_values("date", ascending=False).head(n)
    if df.empty:
        return {"error": f"Team '{team_name}' not found"}

    form = []
    for _, row in df.iterrows():
        form.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "opponent": row["opponent"],
            "venue": row["venue"],
            "result": row["result"],
            "gf": int(row["gf"]),
            "ga": int(row["ga"]),
            "xg": round(float(row["xg"]), 2) if pd.notna(row["xg"]) else None,
        })

    return {
        "team": team_name,
        "form": form,
        "summary": {
            "wins": sum(1 for f in form if f["result"] == "W"),
            "draws": sum(1 for f in form if f["result"] == "D"),
            "losses": sum(1 for f in form if f["result"] == "L"),
            "goals_scored": sum(f["gf"] for f in form),
            "goals_conceded": sum(f["ga"] for f in form),
        },
    }


@router.get("/api/head2head")
def head_to_head(team1: str, team2: str, limit: int = 10):
    limit = min(limit, 50)
    df = state.matches_rolling[
        (state.matches_rolling["team"] == team1) & (state.matches_rolling["opponent"] == team2)
    ].sort_values("date", ascending=False).head(limit)

    matches_list = []
    for _, row in df.iterrows():
        matches_list.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "venue": row["venue"],
            "result": row["result"],
            "gf": int(row["gf"]),
            "ga": int(row["ga"]),
            "xg": round(float(row["xg"]), 2) if pd.notna(row["xg"]) else None,
            "season": row["season"],
            "round": row["round"],
        })

    wins = sum(1 for m in matches_list if m["result"] == "W")
    draws = sum(1 for m in matches_list if m["result"] == "D")
    losses = sum(1 for m in matches_list if m["result"] == "L")
    avg_gf = round(sum(m["gf"] for m in matches_list) / max(len(matches_list), 1), 2)
    avg_ga = round(sum(m["ga"] for m in matches_list) / max(len(matches_list), 1), 2)

    return {
        "team": team1,
        "opponent": team2,
        "total_matches": len(matches_list),
        "wins": wins,
        "draws": draws,
        "losses": losses,
        "avg_goals_scored": avg_gf,
        "avg_goals_conceded": avg_ga,
        "matches": matches_list,
    }


@router.get("/api/team/{team_name}/xg_trend")
def get_xg_trend(team_name: str, season: str = "2025-26"):
    df = state.matches_rolling[
        (state.matches_rolling["team"] == team_name) & (state.matches_rolling["season"] == season)
    ].sort_values("date")

    if df.empty:
        return {"error": f"No data for {team_name} in {season}"}

    trend = []
    cum_gf = 0
    cum_xg = 0.0
    cum_ga = 0
    cum_xgc = 0.0
    for _, row in df.iterrows():
        cum_gf += int(row["gf"])
        cum_xg += float(row["xg"]) if pd.notna(row["xg"]) else 0
        cum_ga += int(row["ga"])
        cum_xgc += float(row["xgc"]) if pd.notna(row["xgc"]) else 0
        trend.append({
            "date": row["date"].strftime("%Y-%m-%d"),
            "round": row["round"],
            "gf": int(row["gf"]),
            "xg": round(float(row["xg"]), 2) if pd.notna(row["xg"]) else None,
            "ga": int(row["ga"]),
            "xgc": round(float(row["xgc"]), 2) if pd.notna(row["xgc"]) else None,
            "cum_gf": cum_gf,
            "cum_xg": round(cum_xg, 2),
            "cum_ga": cum_ga,
            "cum_xgc": round(cum_xgc, 2),
            "opponent": row["opponent"],
            "venue": row["venue"],
            "result": row["result"],
        })

    return {"team": team_name, "season": season, "trend": trend}


@router.get("/api/team/{team_name}/season_points")
def get_season_points(team_name: str, seasons: str = "2025-26,2024-25"):
    season_list = [s.strip() for s in seasons.split(",")]
    result = {}

    for s in season_list:
        df = state.matches_rolling[
            (state.matches_rolling["team"] == team_name) & (state.matches_rolling["season"] == s)
        ].sort_values("date")

        if df.empty:
            continue

        points_data = []
        cum_points = 0
        for i, (_, row) in enumerate(df.iterrows()):
            if row["result"] == "W":
                cum_points += 3
            elif row["result"] == "D":
                cum_points += 1
            points_data.append({
                "match": i + 1,
                "round": row["round"],
                "points": cum_points,
                "result": row["result"],
                "opponent": row["opponent"],
            })
        result[s] = points_data

    return {"team": team_name, "seasons": result}


@router.get("/api/team/{team_name}/stats")
def get_team_stats(team_name: str, season: str = "2025-26"):
    df = state.matches_rolling[
        (state.matches_rolling["team"] == team_name) & (state.matches_rolling["season"] == season)
    ].sort_values("date")

    if df.empty:
        return {"error": f"No data for {team_name} in {season}"}

    all_seasons = sorted(
        state.matches_rolling[state.matches_rolling["team"] == team_name]["season"].unique().tolist()
    )

    wins = int((df["result"] == "W").sum())
    draws = int((df["result"] == "D").sum())
    losses = int((df["result"] == "L").sum())
    gf = int(df["gf"].sum())
    ga = int(df["ga"].sum())
    clean_sheets = int((df["ga"] == 0).sum())

    home = df[df["venue"] == "Home"]
    away = df[df["venue"] == "Away"]

    return {
        "team": team_name,
        "season": season,
        "available_seasons": all_seasons,
        "played": len(df),
        "wins": wins,
        "draws": draws,
        "losses": losses,
        "gf": gf,
        "ga": ga,
        "gd": gf - ga,
        "points": wins * 3 + draws,
        "clean_sheets": clean_sheets,
        "xg": round(float(df["xg"].sum()), 1),
        "xa": round(float(df["xa"].sum()), 1),
        "xgc": round(float(df["xgc"].sum()), 1),
        "avg_threat": round(float(df["threat"].mean()), 1),
        "avg_creativity": round(float(df["creativity"].mean()), 1),
        "form": df.tail(5)["result"].tolist(),
        "home_record": {
            "played": len(home),
            "wins": int((home["result"] == "W").sum()),
            "draws": int((home["result"] == "D").sum()),
            "losses": int((home["result"] == "L").sum()),
            "gf": int(home["gf"].sum()),
            "ga": int(home["ga"].sum()),
        },
        "away_record": {
            "played": len(away),
            "wins": int((away["result"] == "W").sum()),
            "draws": int((away["result"] == "D").sum()),
            "losses": int((away["result"] == "L").sum()),
            "gf": int(away["gf"].sum()),
            "ga": int(away["ga"].sum()),
        },
        "recent_matches": [
            {
                "date": row["date"].strftime("%Y-%m-%d"),
                "opponent": row["opponent"],
                "venue": row["venue"],
                "result": row["result"],
                "gf": int(row["gf"]),
                "ga": int(row["ga"]),
                "xg": round(float(row["xg"]), 2) if pd.notna(row["xg"]) else None,
                "round": row["round"],
            }
            for _, row in df.tail(10).iloc[::-1].iterrows()
        ],
    }
