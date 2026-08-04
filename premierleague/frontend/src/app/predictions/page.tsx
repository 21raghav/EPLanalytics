"use client";

import { useEffect, useState } from "react";
import { fetchAPI, type PredictionResponse } from "@/lib/api";

const SEASONS = ["2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20"];

export default function PredictionsPage() {
  const [data, setData] = useState<PredictionResponse | null>(null);
  const [season, setSeason] = useState("2025-26");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setData(null);
    setError(null);
    (async () => {
      try {
        const d = await fetchAPI<PredictionResponse>("/predictions", { season });
        setData(d);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load predictions");
      } finally {
        setLoading(false);
      }
    })();
  }, [season]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Model Predictions</h1>
          <p className="text-[var(--text-secondary)]">
            RandomForest predictions vs actual match results
          </p>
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
        <div className="text-center py-12 text-[var(--text-secondary)]">Loading predictions...</div>
      ) : error ? (
        <div className="bg-[var(--red)]/10 border border-[var(--red)]/30 rounded-xl p-6 text-center">
          <h2 className="text-lg font-semibold text-[var(--red)]">Predictions unavailable</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            The prediction service could not be reached. Make sure the FastAPI and Node services are running, then try again.
          </p>
          <p className="mt-2 text-xs text-[var(--text-secondary)]/70">{error}</p>
        </div>
      ) : data ? (
        <>
          {season <= "2023-24" && (
            <div className="text-xs bg-[var(--yellow)]/10 text-[var(--yellow)] border border-[var(--yellow)]/30 px-4 py-2.5 rounded-lg">
              ⚠ {season} was part of the model&apos;s training data — accuracy figures are inflated and do not reflect real predictive performance.
            </div>
          )}
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Predictions" value={data.total} />
            <StatCard label="Correct" value={data.correct_count} color="green" />
            <StatCard label="Accuracy" value={`${(data.accuracy * 100).toFixed(1)}%`} color="accent" />
            <StatCard label="Precision" value={`${(data.precision * 100).toFixed(1)}%`} color="accent" />
          </div>

          {/* Results Table */}
          <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
            <h2 className="text-lg font-semibold mb-4">Prediction Results</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                    <th className="text-left py-2 px-2">Date</th>
                    <th className="text-left py-2 px-2">Round</th>
                    <th className="text-left py-2 px-2">Team</th>
                    <th className="text-left py-2 px-2">Opponent</th>
                    <th className="text-center py-2 px-2">Venue</th>
                    <th className="text-center py-2 px-2">Score</th>
                    <th className="text-center py-2 px-2">Actual</th>
                    <th className="text-center py-2 px-2">Predicted</th>
                    <th className="text-center py-2 px-2">Correct?</th>
                  </tr>
                </thead>
                <tbody>
                  {data.predictions.map((p, i) => (
                    <tr
                      key={i}
                      className="border-b border-[var(--border)]/50 hover:bg-[var(--bg-primary)]/50"
                    >
                      <td className="py-2 px-2 text-[var(--text-secondary)]">{p.date}</td>
                      <td className="py-2 px-2 text-[var(--text-secondary)]">{p.round}</td>
                      <td className="py-2 px-2 font-medium">{p.team}</td>
                      <td className="py-2 px-2">{p.opponent}</td>
                      <td className="text-center py-2 px-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          p.venue === "Home"
                            ? "bg-[var(--green)]/20 text-[var(--green)]"
                            : "bg-[var(--red)]/20 text-[var(--red)]"
                        }`}>
                          {p.venue}
                        </span>
                      </td>
                      <td className="text-center py-2 px-2 font-mono">{p.gf}-{p.ga}</td>
                      <td className="text-center py-2 px-2">
                        <ResultBadge result={p.actual_result} />
                      </td>
                      <td className="text-center py-2 px-2">
                        {p.predicted_win ? "Win" : "Not Win"}
                      </td>
                      <td className="text-center py-2 px-2">
                        {p.correct ? (
                          <span className="text-[var(--green)]">✓</span>
                        ) : (
                          <span className="text-[var(--red)]">✗</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  const colorClass = color === "green"
    ? "text-[var(--green)]"
    : color === "accent"
    ? "text-[var(--accent)]"
    : "text-white";

  return (
    <div className="bg-[var(--bg-card)] rounded-xl p-4 border border-[var(--border)]">
      <div className="text-sm text-[var(--text-secondary)]">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${colorClass}`}>{value}</div>
    </div>
  );
}

function ResultBadge({ result }: { result: string }) {
  const styles = {
    W: "bg-[var(--green)]/20 text-[var(--green)]",
    D: "bg-[var(--yellow)]/20 text-[var(--yellow)]",
    L: "bg-[var(--red)]/20 text-[var(--red)]",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${styles[result as keyof typeof styles] || ""}`}>
      {result}
    </span>
  );
}
