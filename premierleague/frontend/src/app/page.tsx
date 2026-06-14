"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchAPI,
  type Standing,
  type PredictResult,
  type H2HResponse,
  type ScorePredictResponse,
} from "@/lib/api";
import FormStreak from "@/components/charts/FormStreak";
import ConfidenceGauge from "@/components/charts/ConfidenceGauge";

const SEASONS = ["2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20"];

export default function Dashboard() {
  const [standings, setStandings] = useState<Standing[]>([]);
  const [season, setSeason] = useState("2025-26");
  const [teams, setTeams] = useState<string[]>([]);
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [prediction, setPrediction] = useState<PredictResult | null>(null);
  const [h2h, setH2h] = useState<H2HResponse | null>(null);
  const [scorePred, setScorePred] = useState<ScorePredictResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const d = await fetchAPI<{ teams: string[] }>("/teams");
        setTeams(d.teams);
        if (d.teams.length >= 2) {
          setHomeTeam(d.teams[0]);
          setAwayTeam(d.teams[1]);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const d = await fetchAPI<{ standings: Standing[] }>("/standings_with_form", { season });
        setStandings(d.standings);
      } finally {
        setLoading(false);
      }
    })();
  }, [season]);

  async function handlePredict() {
    if (!homeTeam || !awayTeam || homeTeam === awayTeam) return;
    setPredicting(true);
    try {
      const [res, h2hRes, scoreRes] = await Promise.all([
        fetchAPI<PredictResult>("/predict", { home_team: homeTeam, away_team: awayTeam }),
        fetchAPI<H2HResponse>("/head2head", { team1: homeTeam, team2: awayTeam, limit: "5" }),
        fetchAPI<ScorePredictResponse>("/predict_score", { home_team: homeTeam, away_team: awayTeam }),
      ]);
      setPrediction(res);
      setH2h(h2hRes);
      setScorePred(scoreRes);
    } catch {
      // API error — button re-enables via finally
    } finally {
      setPredicting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="pl-card pitch-stripes overflow-hidden relative p-6 sm:p-8">
        <div className="pl-gradient absolute -top-20 -right-20 w-64 h-64 rounded-full blur-3xl opacity-20" />
        <p className="section-label mb-2">Premier League · 2019–2026</p>
        <h1 className="text-4xl sm:text-5xl font-extrabold mb-2 tracking-tight">
          Match<span className="text-[var(--accent)]">day</span> Analytics
        </h1>
        <p className="text-[var(--text-secondary)] max-w-xl">
          Live standingsteam &amp; player stats, and ML-powered match predictions
        </p>
      </div>

      {/* Match Predictor */}
      <div className="pl-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="pl-gradient w-1 h-5 rounded-full" />
          <h2 className="text-xl font-bold">Match Predictor</h2>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Home Team</label>
            <select
              value={homeTeam}
              onChange={(e) => setHomeTeam(e.target.value)}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
            >
              {teams.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <span className="text-[var(--text-secondary)] font-bold pb-2">vs</span>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Away Team</label>
            <select
              value={awayTeam}
              onChange={(e) => setAwayTeam(e.target.value)}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
            >
              {teams.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handlePredict}
            disabled={predicting || homeTeam === awayTeam}
            className="pl-gradient hover:opacity-90 disabled:opacity-40 text-white px-6 py-2 rounded-lg text-sm font-bold uppercase tracking-wide transition-opacity"
          >
            {predicting ? "Predicting..." : "Predict"}
          </button>
        </div>

        {prediction && (
          <div className="mt-6 space-y-6">
            {/* Confidence Gauge */}
            <ConfidenceGauge
              homeWin={prediction.home_win}
              draw={prediction.draw}
              awayWin={prediction.away_win}
              homeTeam={prediction.home_team}
              awayTeam={prediction.away_team}
            />

            {/* Form Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[var(--bg-primary)] rounded-lg p-4">
                <div className="text-sm text-[var(--text-secondary)] mb-2">{prediction.home_team} (Home)</div>
                {prediction.home_form.avg_xg !== null && (
                  <div className="space-y-1 text-sm">
                    <div>Avg GF: <span className="text-[var(--green)] font-medium">{prediction.home_form.avg_gf}</span></div>
                    <div>Avg GA: <span className="text-[var(--red)] font-medium">{prediction.home_form.avg_ga}</span></div>
                    <div>Avg xG: <span className="text-[var(--accent)] font-medium">{prediction.home_form.avg_xg}</span></div>
                  </div>
                )}
              </div>
              <div className="bg-[var(--bg-primary)] rounded-lg p-4">
                <div className="text-sm text-[var(--text-secondary)] mb-2">{prediction.away_team} (Away)</div>
                {prediction.away_form.avg_xg !== null && (
                  <div className="space-y-1 text-sm">
                    <div>Avg GF: <span className="text-[var(--green)] font-medium">{prediction.away_form.avg_gf}</span></div>
                    <div>Avg GA: <span className="text-[var(--red)] font-medium">{prediction.away_form.avg_ga}</span></div>
                    <div>Avg xG: <span className="text-[var(--accent)] font-medium">{prediction.away_form.avg_xg}</span></div>
                  </div>
                )}
              </div>
            </div>

            {/* Poisson Score Predictions */}
            {scorePred && (
              <div className="bg-[var(--bg-primary)] rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-3 text-[var(--text-secondary)]">Predicted Scorelines (Poisson)</h3>
                <div className="flex gap-2 mb-3">
                  <span className="text-xs text-[var(--text-secondary)]">Expected Goals:</span>
                  <span className="text-xs font-medium text-[var(--green)]">{scorePred.home_team} {scorePred.home_expected_goals}</span>
                  <span className="text-xs text-[var(--text-secondary)]">-</span>
                  <span className="text-xs font-medium text-[var(--red)]">{scorePred.away_expected_goals} {scorePred.away_team}</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {scorePred.top_scorelines.map((s, i) => (
                    <div key={i} className="bg-[var(--bg-secondary)] rounded p-2 text-center">
                      <div className="font-mono font-bold text-sm">{s.home_goals}-{s.away_goals}</div>
                      <div className="text-xs text-[var(--text-secondary)]">{(s.probability * 100).toFixed(1)}%</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Head-to-Head */}
            {h2h && h2h.total_matches > 0 && (
              <div className="bg-[var(--bg-primary)] rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-3 text-[var(--text-secondary)]">
                  Head-to-Head ({h2h.team} perspective, last {h2h.total_matches})
                </h3>
                <div className="flex gap-6 mb-3 text-sm">
                  <div>
                    <span className="text-[var(--green)] font-bold text-lg">{h2h.wins}</span>
                    <span className="text-[var(--text-secondary)] ml-1">W</span>
                  </div>
                  <div>
                    <span className="text-[var(--yellow)] font-bold text-lg">{h2h.draws}</span>
                    <span className="text-[var(--text-secondary)] ml-1">D</span>
                  </div>
                  <div>
                    <span className="text-[var(--red)] font-bold text-lg">{h2h.losses}</span>
                    <span className="text-[var(--text-secondary)] ml-1">L</span>
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Avg: {h2h.avg_goals_scored} - {h2h.avg_goals_conceded}
                  </div>
                </div>
                <div className="space-y-1">
                  {h2h.matches.map((m, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs">
                      <span className="text-[var(--text-secondary)] w-20">{m.date}</span>
                      <span className={`w-4 h-4 rounded-sm flex items-center justify-center text-[10px] font-bold text-white ${
                        m.result === "W" ? "bg-[var(--green)]" : m.result === "D" ? "bg-[var(--yellow)]" : "bg-[var(--red)]"
                      }`}>{m.result}</span>
                      <span className="font-mono">{m.gf}-{m.ga}</span>
                      <span className="text-[var(--text-secondary)]">({m.venue})</span>
                      <span className="text-[var(--text-secondary)]">{m.season}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Standings Table */}
      <div className="pl-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="pl-gradient w-1 h-5 rounded-full" />
            <h2 className="text-xl font-bold">Standings</h2>
          </div>
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
          >
            {SEASONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-8 text-[var(--text-secondary)]">
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-8 bg-[var(--bg-primary)] rounded animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular">
              <thead>
                <tr className="section-label border-b border-[var(--border)] [&>th]:py-2.5 [&>th]:px-2 [&>th]:font-bold">
                  <th className="text-center w-10">#</th>
                  <th className="text-left">Team</th>
                  <th className="text-left">Form</th>
                  <th className="text-center">P</th>
                  <th className="text-center">W</th>
                  <th className="text-center">D</th>
                  <th className="text-center">L</th>
                  <th className="text-center">GF</th>
                  <th className="text-center">GA</th>
                  <th className="text-center">GD</th>
                  <th className="text-center">xG</th>
                  <th className="text-center text-white">Pts</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((team) => {
                  // UCL (1-4) / Europa (5) / relegation (last 3)
                  const pos = team.position;
                  const total = standings.length;
                  const bar =
                    pos <= 4 ? "bg-[var(--cyan)]"
                    : pos === 5 ? "bg-[var(--purple)]"
                    : pos > total - 3 ? "bg-[var(--red)]"
                    : "bg-transparent";
                  return (
                    <tr
                      key={team.team}
                      className="border-b border-[var(--border)]/40 hover:bg-[var(--bg-elevated)]/60 transition-colors group"
                    >
                      <td className="py-2 px-2 relative">
                        <span className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-full ${bar}`} />
                        <span className="block text-center font-semibold text-[var(--text-secondary)]">{pos}</span>
                      </td>
                      <td className="py-2 px-2 font-semibold">
                        <Link
                          href={`/teams/${encodeURIComponent(team.team)}`}
                          className="flex items-center gap-2.5 group-hover:text-[var(--accent)] transition-colors"
                        >
                          <span className="grid place-items-center w-6 h-6 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)] text-[10px] font-display font-bold text-[var(--text-secondary)]">
                            {team.team.slice(0, 3).toUpperCase()}
                          </span>
                          {team.team}
                        </Link>
                      </td>
                      <td className="py-2 px-2">
                        {team.form && <FormStreak form={team.form} />}
                      </td>
                      <td className="text-center py-2 px-2 text-[var(--text-secondary)]">{team.played}</td>
                      <td className="text-center py-2 px-2 text-[var(--green)]">{team.wins}</td>
                      <td className="text-center py-2 px-2 text-[var(--yellow)]">{team.draws}</td>
                      <td className="text-center py-2 px-2 text-[var(--red)]">{team.losses}</td>
                      <td className="text-center py-2 px-2">{team.gf}</td>
                      <td className="text-center py-2 px-2">{team.ga}</td>
                      <td className="text-center py-2 px-2">{team.gd > 0 ? `+${team.gd}` : team.gd}</td>
                      <td className="text-center py-2 px-2 text-[var(--text-secondary)]">{team.xg}</td>
                      <td className="text-center py-2 px-2 font-display font-bold text-base text-white">{team.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex flex-wrap gap-4 mt-4 text-[11px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[var(--cyan)]" /> Champions League</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[var(--purple)]" /> Europa League</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[var(--red)]" /> Relegation</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
