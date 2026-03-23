"""FPL GitHub data scraping — ported from notebooks/scraping.ipynb."""

from io import StringIO

import pandas as pd
import requests as http_requests

from .config import FPL_BASE, PLAYER_SEASON, SEASONS


def _fetch_csv(url: str) -> pd.DataFrame:
    resp = http_requests.get(url, timeout=30)
    resp.raise_for_status()
    return pd.read_csv(StringIO(resp.text))


def _load_season_data(season: str):
    fixtures = _fetch_csv(f"{FPL_BASE}/{season}/fixtures.csv")
    teams = _fetch_csv(f"{FPL_BASE}/{season}/teams.csv")
    gw = _fetch_csv(f"{FPL_BASE}/{season}/gws/merged_gw.csv")
    team_map = dict(zip(teams["id"], teams["name"]))

    if "team" not in gw.columns:
        fix_home = fixtures.set_index("id")["team_h"].to_dict()
        fix_away = fixtures.set_index("id")["team_a"].to_dict()
        gw["team"] = gw.apply(
            lambda r: fix_home.get(r["fixture"]) if r["was_home"] else fix_away.get(r["fixture"]),
            axis=1,
        )
        gw["team"] = gw["team"].map(team_map)

    for col in ["expected_goals", "expected_assists", "expected_goals_conceded"]:
        if col not in gw.columns:
            gw[col] = float("nan")

    return fixtures, teams, team_map, gw


def _build_team_match_stats(gw: pd.DataFrame, team_map: dict) -> pd.DataFrame:
    ts = gw.groupby(
        ["fixture", "team", "was_home", "opponent_team", "kickoff_time",
         "team_h_score", "team_a_score", "round"]
    ).agg(
        xg=("expected_goals", "sum"),
        xa=("expected_assists", "sum"),
        xgc=("expected_goals_conceded", "first"),
        saves=("saves", "sum"),
        threat=("threat", "sum"),
        creativity=("creativity", "sum"),
    ).reset_index()
    ts["team_name"] = ts["team"]
    ts["opponent_name"] = ts["opponent_team"].map(team_map)
    return ts


def _transform_to_match_rows(ts: pd.DataFrame, season: str) -> pd.DataFrame:
    rows = []
    for _, row in ts.iterrows():
        kickoff = pd.to_datetime(row["kickoff_time"])
        if row["was_home"]:
            gf, ga, venue = row["team_h_score"], row["team_a_score"], "Home"
        else:
            gf, ga, venue = row["team_a_score"], row["team_h_score"], "Away"
        if gf > ga:
            result = "W"
        elif gf < ga:
            result = "L"
        else:
            result = "D"
        rows.append({
            "date": kickoff.strftime("%Y-%m-%d"),
            "time": kickoff.strftime("%H:%M"),
            "round": f"Matchweek {row['round']}",
            "day": kickoff.strftime("%a"),
            "venue": venue,
            "result": result,
            "gf": int(gf) if pd.notna(gf) else None,
            "ga": int(ga) if pd.notna(ga) else None,
            "opponent": row["opponent_name"],
            "xg": round(row["xg"], 2),
            "xa": round(row["xa"], 2),
            "xgc": round(row["xgc"], 2) if pd.notna(row["xgc"]) else None,
            "threat": round(row["threat"], 1),
            "creativity": round(row["creativity"], 1),
            "saves": int(row["saves"]),
            "season": season,
            "team": row["team_name"],
        })
    return pd.DataFrame(rows)


def scrape_all_seasons() -> pd.DataFrame:
    """Fetch all seasons from GitHub FPL repo and return a combined DataFrame."""
    all_matches = []
    for season in SEASONS:
        try:
            fixtures, _teams, team_map, gw = _load_season_data(season)
            ts = _build_team_match_stats(gw, team_map)
            finished = ts[ts["team_h_score"].notna() & ts["team_a_score"].notna()]
            match_df = _transform_to_match_rows(finished, season)
            all_matches.append(match_df)
            print(f"  {season}: {len(match_df)} rows")
        except Exception as e:
            print(f"  {season}: error — {e}")
    matches = pd.concat(all_matches, ignore_index=True)
    matches = matches.dropna(subset=["gf", "ga"])
    matches["date"] = pd.to_datetime(matches["date"])
    matches = matches.sort_values(["date", "team"]).reset_index(drop=True)
    return matches


def load_player_data():
    """Load player-level data from GitHub FPL repo."""
    from . import state

    url = f"{FPL_BASE}/{PLAYER_SEASON}/gws/merged_gw.csv"
    resp = http_requests.get(url, timeout=30)
    if resp.status_code != 200:
        print(f"Warning: Could not fetch player data: {resp.status_code}")
        return

    df = pd.read_csv(StringIO(resp.text))

    num_cols = [
        "minutes", "goals_scored", "assists", "clean_sheets", "goals_conceded",
        "saves", "penalties_saved", "penalties_missed", "yellow_cards", "red_cards",
        "bonus", "bps", "influence", "creativity", "threat", "ict_index",
        "expected_goals", "expected_assists", "expected_goal_involvements",
        "expected_goals_conceded", "total_points", "starts",
        "clearances_blocks_interceptions", "defensive_contribution",
        "recoveries", "tackles",
    ]
    for col in num_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)

    state.players_df = df
    print(f"Loaded {len(df)} player-gameweek rows, {df['name'].nunique()} unique players")


def load_upcoming_fixtures():
    """Load unplayed fixtures from the current season."""
    from . import state

    try:
        fixtures = _fetch_csv(f"{FPL_BASE}/{PLAYER_SEASON}/fixtures.csv")
        teams = _fetch_csv(f"{FPL_BASE}/{PLAYER_SEASON}/teams.csv")
        team_map = dict(zip(teams["id"], teams["name"]))

        upcoming = fixtures[
            fixtures["team_h_score"].isna()
            & fixtures["kickoff_time"].notna()
        ].copy()
        upcoming = upcoming.sort_values("kickoff_time")

        result = []
        for _, row in upcoming.iterrows():
            kickoff = pd.to_datetime(row["kickoff_time"])
            result.append({
                "date": kickoff.strftime("%Y-%m-%d"),
                "time": kickoff.strftime("%H:%M"),
                "home_team": team_map.get(row["team_h"], f"Team {row['team_h']}"),
                "away_team": team_map.get(row["team_a"], f"Team {row['team_a']}"),
                "event": int(row["event"]) if pd.notna(row["event"]) else None,
            })

        state.upcoming_fixtures = result
        print(f"Loaded {len(result)} upcoming fixtures")
    except Exception as e:
        print(f"Warning: Could not load upcoming fixtures: {e}")
