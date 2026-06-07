"use client";

import { useEffect, useState } from "react";
import { fetchAPI, type Match } from "@/lib/api";

const SEASONS = ["2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20"];

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<string[]>([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [season, setSeason] = useState("2025-26");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const d = await fetchAPI<{ teams: string[] }>("/teams");
        setTeams(d.teams);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const params: Record<string, string> = { season, limit: "200" };
        if (selectedTeam) params.team = selectedTeam;
        const d = await fetchAPI<{ matches: Match[] }>("/matches", params);
        setMatches(d.matches);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedTeam, season]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Match History</h1>
          <p className="text-[var(--text-secondary)]">Browse all EPL match results</p>
        </div>
        <div className="flex gap-3">
          <select
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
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
      </div>

      <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
        {loading ? (
          <div className="text-center py-12 text-[var(--text-secondary)]">Loading matches...</div>
        ) : matches.length === 0 ? (
          <div className="text-center py-12 text-[var(--text-secondary)]">No matches found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="text-left py-2 px-2">Date</th>
                  <th className="text-left py-2 px-2">Round</th>
                  <th className="text-left py-2 px-2">Team</th>
                  <th className="text-center py-2 px-2">Venue</th>
                  <th className="text-left py-2 px-2">Opponent</th>
                  <th className="text-center py-2 px-2">Result</th>
                  <th className="text-center py-2 px-2">Score</th>
                  <th className="text-center py-2 px-2">xG</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m, i) => (
                  <tr
                    key={i}
                    className="border-b border-[var(--border)]/50 hover:bg-[var(--bg-primary)]/50 transition-colors"
                  >
                    <td className="py-2 px-2 text-[var(--text-secondary)]">{m.date}</td>
                    <td className="py-2 px-2 text-[var(--text-secondary)]">{m.round}</td>
                    <td className="py-2 px-2 font-medium">{m.team}</td>
                    <td className="text-center py-2 px-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        m.venue === "Home"
                          ? "bg-[var(--green)]/20 text-[var(--green)]"
                          : "bg-[var(--red)]/20 text-[var(--red)]"
                      }`}>
                        {m.venue}
                      </span>
                    </td>
                    <td className="py-2 px-2">{m.opponent}</td>
                    <td className="text-center py-2 px-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        m.result === "W"
                          ? "bg-[var(--green)]/20 text-[var(--green)]"
                          : m.result === "D"
                          ? "bg-[var(--yellow)]/20 text-[var(--yellow)]"
                          : "bg-[var(--red)]/20 text-[var(--red)]"
                      }`}>
                        {m.result}
                      </span>
                    </td>
                    <td className="text-center py-2 px-2 font-mono">{m.gf}-{m.ga}</td>
                    <td className="text-center py-2 px-2 text-[var(--text-secondary)]">
                      {m.xg !== null ? m.xg.toFixed(2) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
