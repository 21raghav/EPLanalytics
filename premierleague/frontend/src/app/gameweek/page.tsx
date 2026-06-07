"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchAPI,
  type GameweekResponse,
  type ScorePredictResponse,
} from "@/lib/api";

const SEASONS = ["2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20"];

export default function GameweekPage() {
  const [data, setData] = useState<GameweekResponse | null>(null);
  const [season, setSeason] = useState("2025-26");
  const [round, setRound] = useState("");
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<Record<string, ScorePredictResponse>>({});
  const [loadingPreds, setLoadingPreds] = useState(false);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const params: Record<string, string> = { season };
        if (round) params.gw_round = round;
        const d = await fetchAPI<GameweekResponse>("/gameweek", params);
        setData(d);
        if (!round && d.current_round) setRound(d.current_round);
      } finally {
        setLoading(false);
      }
    })();
  }, [season, round]);

  async function loadPredictions() {
    if (!data || data.matches.length === 0) return;
    setLoadingPreds(true);
    try {
      const entries = await Promise.all(
        data.matches.map(async (m) => {
          try {
            const res = await fetchAPI<ScorePredictResponse>("/predict_score", {
              home_team: m.home_team,
              away_team: m.away_team,
            });
            return [`${m.home_team}-${m.away_team}`, res] as const;
          } catch {
            return null;
          }
        })
      );
      const preds: Record<string, ScorePredictResponse> = {};
      for (const e of entries) if (e) preds[e[0]] = e[1];
      setPredictions(preds);
    } finally {
      setLoadingPreds(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Gameweek View</h1>
          <p className="text-[var(--text-secondary)]">All matches by round with predictions</p>
        </div>
        <div className="flex gap-3">
          <select
            value={season}
            onChange={(e) => { setSeason(e.target.value); setRound(""); setPredictions({}); }}
            className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
          >
            {SEASONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {data && data.rounds.length > 0 && (
            <select
              value={round}
              onChange={(e) => { setRound(e.target.value); setPredictions({}); }}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
            >
              {data.rounds.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-[var(--bg-card)] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : data && data.matches.length > 0 ? (
        <>
          <div className="flex justify-end">
            <button
              onClick={loadPredictions}
              disabled={loadingPreds}
              className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
            >
              {loadingPreds ? "Loading predictions..." : "Show Predictions"}
            </button>
          </div>

          <div className="space-y-3">
            {data.matches.map((m, i) => {
              const key = `${m.home_team}-${m.away_team}`;
              const pred = predictions[key];

              return (
                <div
                  key={i}
                  className="bg-[var(--bg-card)] rounded-xl p-5 border border-[var(--border)]"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-[var(--text-secondary)] mb-2">{m.date} &middot; {m.round}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/teams/${encodeURIComponent(m.home_team)}`}
                      className="text-lg font-semibold hover:text-[var(--accent)] transition-colors flex-1 text-right pr-4"
                    >
                      {m.home_team}
                    </Link>
                    <div className="flex items-center gap-2 px-4">
                      <span className="text-2xl font-bold font-mono">{m.home_gf}</span>
                      <span className="text-[var(--text-secondary)]">-</span>
                      <span className="text-2xl font-bold font-mono">{m.away_gf}</span>
                    </div>
                    <Link
                      href={`/teams/${encodeURIComponent(m.away_team)}`}
                      className="text-lg font-semibold hover:text-[var(--accent)] transition-colors flex-1 pl-4"
                    >
                      {m.away_team}
                    </Link>
                  </div>
                  {m.home_xg !== null && (
                    <div className="text-center text-xs text-[var(--text-secondary)] mt-1">
                      xG: {m.home_xg}
                    </div>
                  )}

                  {/* Prediction overlay */}
                  {pred && (
                    <div className="mt-3 pt-3 border-t border-[var(--border)]">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-[var(--text-secondary)]">Poisson Model:</span>
                          <span className="text-[var(--green)]">{(pred.home_win_prob * 100).toFixed(0)}%</span>
                          <span className="text-[var(--yellow)]">{(pred.draw_prob * 100).toFixed(0)}%</span>
                          <span className="text-[var(--red)]">{(pred.away_win_prob * 100).toFixed(0)}%</span>
                        </div>
                        <div className="flex gap-1.5">
                          {pred.top_scorelines.slice(0, 3).map((s, j) => (
                            <span key={j} className="bg-[var(--bg-primary)] px-2 py-0.5 rounded text-xs font-mono">
                              {s.home_goals}-{s.away_goals} ({(s.probability * 100).toFixed(0)}%)
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="text-center py-12 text-[var(--text-secondary)]">No matches found for this round</div>
      )}
    </div>
  );
}
