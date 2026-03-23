const API_BASE = "/py-api";

export async function fetchAPI<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(path, window.location.origin);
  url.pathname = `${API_BASE}${path}`;
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function postAPI<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { method: "POST" });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export interface Standing {
  position: number;
  team: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  xg: number;
  xa: number;
  form?: string[];
}

export interface Match {
  date: string;
  team: string;
  opponent: string;
  venue: string;
  result: string;
  gf: number;
  ga: number;
  xg: number | null;
  season: string;
  round: string;
}

export interface Prediction {
  date: string;
  team: string;
  opponent: string;
  venue: string;
  actual_result: string;
  actual_win: number;
  predicted_win: number;
  correct: boolean;
  gf: number;
  ga: number;
  round: string;
}

export interface PredictionResponse {
  predictions: Prediction[];
  accuracy: number;
  precision: number;
  total: number;
  correct_count: number;
}

export interface PredictResult {
  home_team: string;
  away_team: string;
  home_win: number;
  away_win: number;
  draw: number;
  home_form: { avg_gf: number | null; avg_ga: number | null; avg_xg: number | null };
  away_form: { avg_gf: number | null; avg_ga: number | null; avg_xg: number | null };
}

export interface TeamForm {
  date: string;
  opponent: string;
  venue: string;
  result: string;
  gf: number;
  ga: number;
  xg: number | null;
}

export interface H2HMatch {
  date: string;
  venue: string;
  result: string;
  gf: number;
  ga: number;
  xg: number | null;
  season: string;
  round: string;
}

export interface H2HResponse {
  team: string;
  opponent: string;
  total_matches: number;
  wins: number;
  draws: number;
  losses: number;
  avg_goals_scored: number;
  avg_goals_conceded: number;
  matches: H2HMatch[];
}

export interface GameweekMatch {
  date: string;
  home_team: string;
  away_team: string;
  home_gf: number;
  away_gf: number;
  home_xg: number | null;
  result: string;
  round: string;
}

export interface GameweekResponse {
  matches: GameweekMatch[];
  rounds: string[];
  current_round: string;
  season: string;
}

export interface XGTrendPoint {
  date: string;
  round: string;
  gf: number;
  xg: number | null;
  ga: number;
  xgc: number | null;
  cum_gf: number;
  cum_xg: number;
  cum_ga: number;
  cum_xgc: number;
  opponent: string;
  venue: string;
  result: string;
}

export interface XGTrendResponse {
  team: string;
  season: string;
  trend: XGTrendPoint[];
}

export interface SeasonPointsResponse {
  team: string;
  seasons: Record<string, { match: number; round: string; points: number; result: string; opponent: string }[]>;
}

export interface ScorePrediction {
  home_goals: number;
  away_goals: number;
  probability: number;
}

export interface ScorePredictResponse {
  home_team: string;
  away_team: string;
  home_expected_goals: number;
  away_expected_goals: number;
  home_win_prob: number;
  away_win_prob: number;
  draw_prob: number;
  top_scorelines: ScorePrediction[];
}

export interface TeamRecord {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
}

export interface TeamStats {
  team: string;
  season: string;
  available_seasons: string[];
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  clean_sheets: number;
  xg: number;
  xa: number;
  xgc: number;
  avg_threat: number;
  avg_creativity: number;
  form: string[];
  home_record: TeamRecord;
  away_record: TeamRecord;
  recent_matches: {
    date: string;
    opponent: string;
    venue: string;
    result: string;
    gf: number;
    ga: number;
    xg: number | null;
    round: string;
  }[];
}

export interface Player {
  name: string;
  position: string;
  team: string;
  appearances: number;
  minutes: number;
  goals: number;
  assists: number;
  clean_sheets: number;
  saves: number;
  total_points: number;
  xg: number;
  xa: number;
  creativity: number;
  threat: number;
  influence: number;
  tackles: number;
  recoveries: number;
  clearances: number;
  rating: number;
  is_standout?: boolean;
  goals_conceded?: number;
  xgi?: number;
  xgc?: number;
  yellow_cards?: number;
  red_cards?: number;
  goals_per90?: number;
  assists_per90?: number;
  xg_per90?: number;
  saves_per90?: number;
  tackles_per90?: number;
  ict_index?: number;
}

export interface TopPositionPlayer {
  name: string;
  team: string;
  minutes: number;
  rating: number;
  // GK
  saves?: number;
  clean_sheets?: number;
  goals_conceded?: number;
  saves_per90?: number;
  // DEF
  tackles?: number;
  clearances?: number;
  // MID/FWD
  goals?: number;
  assists?: number;
  xg?: number;
  xa?: number;
  creativity?: number;
  threat?: number;
  goals_per90?: number;
}

export interface TopByPositionResponse {
  positions: Record<string, TopPositionPlayer[]>;
}

export interface TeamPlayerOverview {
  team: string;
  players: Player[];
  standouts: Player[];
  total: number;
}

export interface PlayerGameweek {
  gw: number;
  opponent: number;
  was_home: boolean;
  minutes: number;
  goals: number;
  assists: number;
  clean_sheets: number;
  saves: number;
  goals_conceded: number;
  xg: number;
  xa: number;
  total_points: number;
  bonus: number;
  influence: number;
  creativity: number;
  threat: number;
  yellow_cards: number;
  red_cards: number;
}

export interface PlayerDetail {
  name: string;
  position: string;
  team: string;
  gameweeks: PlayerGameweek[];
  season_totals: {
    goals: number;
    assists: number;
    clean_sheets: number;
    saves: number;
    minutes: number;
    total_points: number;
    xg: number;
    xa: number;
    bonus: number;
    yellow_cards: number;
    red_cards: number;
    appearances: number;
  };
}
