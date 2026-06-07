"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  fetchAPI,
  type TeamStats,
  type XGTrendResponse,
  type SeasonPointsResponse,
  type H2HResponse,
} from "@/lib/api";
import FormStreak from "@/components/charts/FormStreak";
import XGTrendChart from "@/components/charts/XGTrendChart";
import SeasonComparisonChart from "@/components/charts/SeasonComparisonChart";

const ALL_SEASONS = ["2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20"];

export default function TeamDetailPage() {
  const params = useParams();
  const teamName = decodeURIComponent(params.team as string);

  const [stats, setStats] = useState<TeamStats | null>(null);
  const [season, setSeason] = useState("2025-26");
  const [xgTrend, setXgTrend] = useState<XGTrendResponse | null>(null);
  const [seasonPoints, setSeasonPoints] = useState<SeasonPointsResponse | null>(null);
  const [compSeason, setCompSeason] = useState("2024-25");
  const [h2hTeam, setH2hTeam] = useState("");
  const [h2h, setH2h] = useState<H2HResponse | null>(null);
  const [teams, setTeams] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const d = await fetchAPI<{ teams: string[] }>("/teams");
        setTeams(d.teams.filter((t) => t !== teamName));
      } catch {}
    })();
  }, [teamName]);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const [s, xg, pts] = await Promise.all([
          fetchAPI<TeamStats>(`/team/${encodeURIComponent(teamName)}/stats`, { season }),
          fetchAPI<XGTrendResponse>(`/team/${encodeURIComponent(teamName)}/xg_trend`, { season }),
          fetchAPI<SeasonPointsResponse>(`/team/${encodeURIComponent(teamName)}/season_points`, {
            seasons: `${season},${compSeason}`,
          }),
        ]);
        setStats(s);
        setXgTrend(xg);
        setSeasonPoints(pts);
      } finally {
        setLoading(false);
      }
    })();
  }, [teamName, season, compSeason]);

  async function loadH2H() {
    if (!h2hTeam) return;
    const res = await fetchAPI<H2HResponse>("/head2head", {
      team1: teamName,
      team2: h2hTeam,
      limit: "10",
    });
    setH2h(res);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 bg-[var(--bg-card)] rounded animate-pulse" />
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-40 bg-[var(--bg-card)] rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (!stats) {
    return <div className="text-[var(--text-secondary)]">Team not found</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link href="/" className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]">
            &larr; Back to Standings
          </Link>
          <h1 className="text-3xl font-bold mt-1">{stats.team}</h1>
          <div className="flex items-center gap-3 mt-2">
            <FormStreak form={stats.form} />
            <span className="text-sm text-[var(--text-secondary)]">
              {stats.points} pts ({stats.wins}W {stats.draws}D {stats.losses}L)
            </span>
          </div>
        </div>
        <select
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
        >
          {(stats.available_seasons || ALL_SEASONS).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <StatBox label="Played" value={stats.played} />
        <StatBox label="Goals For" value={stats.gf} color="green" />
        <StatBox label="Goals Against" value={stats.ga} color="red" />
        <StatBox label="Goal Diff" value={stats.gd > 0 ? `+${stats.gd}` : stats.gd} color={stats.gd > 0 ? "green" : stats.gd < 0 ? "red" : undefined} />
        <StatBox label="xG" value={stats.xg} color="accent" />
        <StatBox label="Clean Sheets" value={stats.clean_sheets} />
        <StatBox label="Creativity" value={stats.avg_creativity} color="accent" />
        <StatBox label="Threat" value={stats.avg_threat} color="red" />
        <StatBox label="xG Against" value={stats.xgc} color="red" />
        <StatBox label="xA" value={stats.xa} color="green" />
        <StatBox label="Home W" value={stats.home_record.wins} color="green" />
        <StatBox label="Away W" value={stats.away_record.wins} color="green" />
      </div>

      {/* Home vs Away Records */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[var(--bg-card)] rounded-xl p-5 border border-[var(--border)]">
          <h3 className="font-semibold mb-3">Home Record</h3>
          <RecordBar record={stats.home_record} />
        </div>
        <div className="bg-[var(--bg-card)] rounded-xl p-5 border border-[var(--border)]">
          <h3 className="font-semibold mb-3">Away Record</h3>
          <RecordBar record={stats.away_record} />
        </div>
      </div>

      {/* xG Trend Chart */}
      {xgTrend && xgTrend.trend && xgTrend.trend.length > 0 && (
        <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
          <h2 className="text-lg font-semibold mb-4">xG Trend — Cumulative</h2>
          <p className="text-xs text-[var(--text-secondary)] mb-3">
            Solid = actual goals, dashed = expected (xG/xGC)
          </p>
          <XGTrendChart data={xgTrend.trend} team={teamName} />
        </div>
      )}

      {/* Season Comparison */}
      {seasonPoints && Object.keys(seasonPoints.seasons).length > 0 && (
        <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Points Accumulation</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Compare with:</span>
              <select
                value={compSeason}
                onChange={(e) => setCompSeason(e.target.value)}
                className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs"
              >
                {ALL_SEASONS.filter((s) => s !== season).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <SeasonComparisonChart data={seasonPoints} />
        </div>
      )}

      {/* Head-to-Head */}
      <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
        <h2 className="text-lg font-semibold mb-4">Head-to-Head</h2>
        <div className="flex items-end gap-3 mb-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Opponent</label>
            <select
              value={h2hTeam}
              onChange={(e) => setH2hTeam(e.target.value)}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Select...</option>
              {teams.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <button
            onClick={loadH2H}
            disabled={!h2hTeam}
            className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Load
          </button>
        </div>
        {h2h && (
          <div>
            <div className="flex gap-6 mb-4 text-sm">
              <div><span className="text-[var(--green)] font-bold text-xl">{h2h.wins}</span> <span className="text-[var(--text-secondary)]">Wins</span></div>
              <div><span className="text-[var(--yellow)] font-bold text-xl">{h2h.draws}</span> <span className="text-[var(--text-secondary)]">Draws</span></div>
              <div><span className="text-[var(--red)] font-bold text-xl">{h2h.losses}</span> <span className="text-[var(--text-secondary)]">Losses</span></div>
              <div className="text-[var(--text-secondary)]">Avg: {h2h.avg_goals_scored} - {h2h.avg_goals_conceded}</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                    <th className="text-left py-2 px-2">Date</th>
                    <th className="text-center py-2 px-2">Result</th>
                    <th className="text-center py-2 px-2">Score</th>
                    <th className="text-center py-2 px-2">Venue</th>
                    <th className="text-center py-2 px-2">xG</th>
                    <th className="text-left py-2 px-2">Season</th>
                  </tr>
                </thead>
                <tbody>
                  {h2h.matches.map((m, i) => (
                    <tr key={i} className="border-b border-[var(--border)]/50">
                      <td className="py-2 px-2 text-[var(--text-secondary)]">{m.date}</td>
                      <td className="text-center py-2 px-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${
                          m.result === "W" ? "bg-[var(--green)]" : m.result === "D" ? "bg-[var(--yellow)]" : "bg-[var(--red)]"
                        }`}>{m.result}</span>
                      </td>
                      <td className="text-center py-2 px-2 font-mono">{m.gf}-{m.ga}</td>
                      <td className="text-center py-2 px-2 text-[var(--text-secondary)]">{m.venue}</td>
                      <td className="text-center py-2 px-2">{m.xg ?? "—"}</td>
                      <td className="py-2 px-2 text-[var(--text-secondary)]">{m.season}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Recent Matches */}
      <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
        <h2 className="text-lg font-semibold mb-4">Recent Matches</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                <th className="text-left py-2 px-2">Date</th>
                <th className="text-left py-2 px-2">Round</th>
                <th className="text-center py-2 px-2">Venue</th>
                <th className="text-left py-2 px-2">Opponent</th>
                <th className="text-center py-2 px-2">Result</th>
                <th className="text-center py-2 px-2">Score</th>
                <th className="text-center py-2 px-2">xG</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_matches.map((m, i) => (
                <tr key={i} className="border-b border-[var(--border)]/50 hover:bg-[var(--bg-primary)]/50">
                  <td className="py-2 px-2 text-[var(--text-secondary)]">{m.date}</td>
                  <td className="py-2 px-2 text-[var(--text-secondary)]">{m.round}</td>
                  <td className="text-center py-2 px-2">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      m.venue === "Home" ? "bg-[var(--green)]/20 text-[var(--green)]" : "bg-[var(--red)]/20 text-[var(--red)]"
                    }`}>{m.venue}</span>
                  </td>
                  <td className="py-2 px-2">
                    <Link
                      href={`/teams/${encodeURIComponent(m.opponent)}`}
                      className="hover:text-[var(--accent)] transition-colors"
                    >
                      {m.opponent}
                    </Link>
                  </td>
                  <td className="text-center py-2 px-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${
                      m.result === "W" ? "bg-[var(--green)]" : m.result === "D" ? "bg-[var(--yellow)]" : "bg-[var(--red)]"
                    }`}>{m.result}</span>
                  </td>
                  <td className="text-center py-2 px-2 font-mono">{m.gf}-{m.ga}</td>
                  <td className="text-center py-2 px-2 text-[var(--text-secondary)]">{m.xg ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string | number; color?: string }) {
  const cls = color === "green" ? "text-[var(--green)]" : color === "red" ? "text-[var(--red)]" : color === "accent" ? "text-[var(--accent)]" : "text-white";
  return (
    <div className="bg-[var(--bg-card)] rounded-lg p-3 border border-[var(--border)]">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      <div className={`text-xl font-bold mt-0.5 ${cls}`}>{value}</div>
    </div>
  );
}

function RecordBar({ record }: { record: { played: number; wins: number; draws: number; losses: number; gf: number; ga: number } }) {
  const total = record.played || 1;
  const wPct = (record.wins / total) * 100;
  const dPct = (record.draws / total) * 100;
  const lPct = (record.losses / total) * 100;

  return (
    <div>
      <div className="flex h-4 rounded-full overflow-hidden mb-2">
        {wPct > 0 && <div className="bg-[var(--green)]" style={{ width: `${wPct}%` }} />}
        {dPct > 0 && <div className="bg-[var(--yellow)]" style={{ width: `${dPct}%` }} />}
        {lPct > 0 && <div className="bg-[var(--red)]" style={{ width: `${lPct}%` }} />}
      </div>
      <div className="flex justify-between text-xs text-[var(--text-secondary)]">
        <span>{record.wins}W {record.draws}D {record.losses}L</span>
        <span>{record.gf} GF / {record.ga} GA</span>
      </div>
    </div>
  );
}
