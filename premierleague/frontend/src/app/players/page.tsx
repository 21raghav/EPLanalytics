"use client";

import { useEffect, useState } from "react";
import {
  fetchAPI,
  type TopByPositionResponse,
  type TopPositionPlayer,
  type TeamPlayerOverview,
  type Player,
} from "@/lib/api";

const POSITIONS = ["GK", "DEF", "MID", "FWD"];
const POS_LABELS: Record<string, string> = {
  GK: "Goalkeepers",
  DEF: "Defenders",
  MID: "Midfielders",
  FWD: "Forwards",
};
const POS_COLORS: Record<string, string> = {
  GK: "text-[var(--yellow)]",
  DEF: "text-[var(--green)]",
  MID: "text-[var(--accent)]",
  FWD: "text-[var(--red)]",
};

type Tab = "top" | "team";
type SortKey = "rating" | "goals" | "assists" | "points" | "minutes" | "xg" | "clean_sheets" | "saves" | "tackles";

export default function PlayersPage() {
  const [tab, setTab] = useState<Tab>("top");
  const [topData, setTopData] = useState<TopByPositionResponse | null>(null);
  const [teams, setTeams] = useState<string[]>([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [teamData, setTeamData] = useState<TeamPlayerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [teamLoading, setTeamLoading] = useState(false);

  // All-players table state
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [posFilter, setPosFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("rating");
  const [allLoading, setAllLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [top, t] = await Promise.all([
          fetchAPI<TopByPositionResponse>("/players/top_by_position", { limit: "8" }),
          fetchAPI<{ teams: string[] }>("/teams"),
        ]);
        setTopData(top);
        setTeams(t.teams);
        if (t.teams.length > 0) setSelectedTeam(t.teams[0]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedTeam) return;
    setTeamLoading(true);
    (async () => {
      try {
        const d = await fetchAPI<TeamPlayerOverview>("/players/team_overview", { team: selectedTeam });
        setTeamData(d);
      } finally {
        setTeamLoading(false);
      }
    })();
  }, [selectedTeam]);

  // Load all players for table
  useEffect(() => {
    setAllLoading(true);
    (async () => {
      try {
        const params: Record<string, string> = { sort_by: sortBy, limit: "100" };
        if (posFilter) params.position = posFilter;
        const d = await fetchAPI<{ players: Player[] }>("/players", params);
        setAllPlayers(d.players);
      } finally {
        setAllLoading(false);
      }
    })();
  }, [posFilter, sortBy]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-40 bg-[var(--bg-card)] rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Players</h1>
        <p className="text-[var(--text-secondary)]">
          Top performers by position, team rosters, and standout players
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-1 bg-[var(--bg-secondary)] rounded-lg p-1 w-fit">
        {([["top", "Top Performers"], ["team", "By Team"]] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === key ? "bg-[var(--accent)] text-white" : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "top" && topData && (
        <>
          {/* Top Performers by Position */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {POSITIONS.map((pos) => (
              <PositionCard
                key={pos}
                position={pos}
                players={topData.positions[pos] || []}
              />
            ))}
          </div>

          {/* Full Players Table */}
          <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <h2 className="text-lg font-semibold">All Players</h2>
              <div className="flex gap-3">
                <select
                  value={posFilter}
                  onChange={(e) => setPosFilter(e.target.value)}
                  className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm"
                >
                  <option value="">All Positions</option>
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>{POS_LABELS[p]}</option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm"
                >
                  <option value="rating">Rating</option>
                  <option value="goals">Goals</option>
                  <option value="assists">Assists</option>
                  <option value="points">FPL Points</option>
                  <option value="xg">xG</option>
                  <option value="minutes">Minutes</option>
                  <option value="clean_sheets">Clean Sheets</option>
                  <option value="saves">Saves</option>
                  <option value="tackles">Tackles</option>
                </select>
              </div>
            </div>

            {allLoading ? (
              <div className="text-center py-8 text-[var(--text-secondary)]">Loading...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                      <th className="text-left py-2 px-2">#</th>
                      <th className="text-left py-2 px-2">Player</th>
                      <th className="text-center py-2 px-2">Pos</th>
                      <th className="text-left py-2 px-2">Team</th>
                      <th className="text-center py-2 px-2">Apps</th>
                      <th className="text-center py-2 px-2">Min</th>
                      <th className="text-center py-2 px-2">G</th>
                      <th className="text-center py-2 px-2">A</th>
                      <th className="text-center py-2 px-2">xG</th>
                      <th className="text-center py-2 px-2">xA</th>
                      <th className="text-center py-2 px-2">CS</th>
                      <th className="text-center py-2 px-2">Pts</th>
                      <th className="text-center py-2 px-2 font-bold">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPlayers.map((p, i) => (
                      <tr key={p.name} className="border-b border-[var(--border)]/50 hover:bg-[var(--bg-primary)]/50">
                        <td className="py-2 px-2 text-[var(--text-secondary)]">{i + 1}</td>
                        <td className="py-2 px-2 font-medium">{p.name}</td>
                        <td className="text-center py-2 px-2">
                          <PosBadge position={p.position} />
                        </td>
                        <td className="py-2 px-2 text-[var(--text-secondary)]">{p.team}</td>
                        <td className="text-center py-2 px-2">{p.appearances}</td>
                        <td className="text-center py-2 px-2">{p.minutes}</td>
                        <td className="text-center py-2 px-2 text-[var(--green)]">{p.goals}</td>
                        <td className="text-center py-2 px-2 text-[var(--accent)]">{p.assists}</td>
                        <td className="text-center py-2 px-2">{p.xg}</td>
                        <td className="text-center py-2 px-2">{p.xa}</td>
                        <td className="text-center py-2 px-2">{p.clean_sheets}</td>
                        <td className="text-center py-2 px-2">{p.total_points}</td>
                        <td className="text-center py-2 px-2 font-bold text-[var(--accent)]">{p.rating}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === "team" && (
        <div className="space-y-6">
          {/* Team Selector */}
          <div className="flex items-center gap-3">
            <label className="text-sm text-[var(--text-secondary)]">Select Team:</label>
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm"
            >
              {teams.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {teamLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-[var(--bg-card)] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : teamData ? (
            <>
              {/* Standout Players */}
              {teamData.standouts.length > 0 && (
                <div className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--accent)]/30">
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <span className="text-[var(--accent)]">★</span> Standout Players
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {teamData.standouts.map((p) => (
                      <StandoutCard key={p.name} player={p} />
                    ))}
                  </div>
                </div>
              )}

              {/* Full Squad by Position */}
              {POSITIONS.map((pos) => {
                const posPlayers = teamData.players.filter((p) => p.position === pos);
                if (posPlayers.length === 0) return null;
                return (
                  <div key={pos} className="bg-[var(--bg-card)] rounded-xl p-6 border border-[var(--border)]">
                    <h3 className={`text-lg font-semibold mb-4 ${POS_COLORS[pos]}`}>
                      {POS_LABELS[pos]} ({posPlayers.length})
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                            <th className="text-left py-2 px-2">Player</th>
                            <th className="text-center py-2 px-2">Apps</th>
                            <th className="text-center py-2 px-2">Min</th>
                            {pos === "GK" ? (
                              <>
                                <th className="text-center py-2 px-2">Saves</th>
                                <th className="text-center py-2 px-2">CS</th>
                                <th className="text-center py-2 px-2">GC</th>
                              </>
                            ) : pos === "DEF" ? (
                              <>
                                <th className="text-center py-2 px-2">G</th>
                                <th className="text-center py-2 px-2">A</th>
                                <th className="text-center py-2 px-2">CS</th>
                                <th className="text-center py-2 px-2">Tackles</th>
                                <th className="text-center py-2 px-2">Clr</th>
                              </>
                            ) : (
                              <>
                                <th className="text-center py-2 px-2">G</th>
                                <th className="text-center py-2 px-2">A</th>
                                <th className="text-center py-2 px-2">xG</th>
                                <th className="text-center py-2 px-2">xA</th>
                              </>
                            )}
                            <th className="text-center py-2 px-2">Pts</th>
                            <th className="text-center py-2 px-2 font-bold">Rating</th>
                          </tr>
                        </thead>
                        <tbody>
                          {posPlayers.map((p) => (
                            <tr
                              key={p.name}
                              className={`border-b border-[var(--border)]/50 hover:bg-[var(--bg-primary)]/50 ${
                                p.is_standout ? "bg-[var(--accent)]/5" : ""
                              }`}
                            >
                              <td className="py-2 px-2 font-medium">
                                {p.is_standout && <span className="text-[var(--accent)] mr-1">★</span>}
                                {p.name}
                              </td>
                              <td className="text-center py-2 px-2">{p.appearances}</td>
                              <td className="text-center py-2 px-2">{p.minutes}</td>
                              {pos === "GK" ? (
                                <>
                                  <td className="text-center py-2 px-2 text-[var(--green)]">{p.saves}</td>
                                  <td className="text-center py-2 px-2">{p.clean_sheets}</td>
                                  <td className="text-center py-2 px-2 text-[var(--red)]">{p.goals_conceded ?? 0}</td>
                                </>
                              ) : pos === "DEF" ? (
                                <>
                                  <td className="text-center py-2 px-2 text-[var(--green)]">{p.goals}</td>
                                  <td className="text-center py-2 px-2 text-[var(--accent)]">{p.assists}</td>
                                  <td className="text-center py-2 px-2">{p.clean_sheets}</td>
                                  <td className="text-center py-2 px-2">{p.tackles}</td>
                                  <td className="text-center py-2 px-2">{p.clearances}</td>
                                </>
                              ) : (
                                <>
                                  <td className="text-center py-2 px-2 text-[var(--green)]">{p.goals}</td>
                                  <td className="text-center py-2 px-2 text-[var(--accent)]">{p.assists}</td>
                                  <td className="text-center py-2 px-2">{p.xg}</td>
                                  <td className="text-center py-2 px-2">{p.xa}</td>
                                </>
                              )}
                              <td className="text-center py-2 px-2">{p.total_points}</td>
                              <td className="text-center py-2 px-2 font-bold text-[var(--accent)]">{p.rating}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function PositionCard({ position, players }: { position: string; players: TopPositionPlayer[] }) {
  const statCols = {
    GK: ["Saves", "CS", "GC", "Sv/90"],
    DEF: ["CS", "Tackles", "Clr", "G", "A"],
    MID: ["G", "A", "xG", "xA", "Cre"],
    FWD: ["G", "A", "xG", "G/90", "Threat"],
  }[position] || [];

  function getStatValues(p: TopPositionPlayer): (string | number)[] {
    if (position === "GK") return [p.saves ?? 0, p.clean_sheets ?? 0, p.goals_conceded ?? 0, p.saves_per90?.toFixed(1) ?? "0"];
    if (position === "DEF") return [p.clean_sheets ?? 0, p.tackles ?? 0, p.clearances ?? 0, p.goals ?? 0, p.assists ?? 0];
    if (position === "MID") return [p.goals ?? 0, p.assists ?? 0, p.xg ?? 0, p.xa ?? 0, p.creativity?.toFixed(0) ?? "0"];
    return [p.goals ?? 0, p.assists ?? 0, p.xg ?? 0, p.goals_per90?.toFixed(2) ?? "0", p.threat?.toFixed(0) ?? "0"];
  }

  return (
    <div className="bg-[var(--bg-card)] rounded-xl p-5 border border-[var(--border)]">
      <h3 className={`font-semibold mb-3 ${POS_COLORS[position]}`}>{POS_LABELS[position]}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[var(--text-secondary)] border-b border-[var(--border)]">
              <th className="text-left py-1.5 px-1">#</th>
              <th className="text-left py-1.5 px-1">Player</th>
              <th className="text-left py-1.5 px-1">Team</th>
              {statCols.map((c) => (
                <th key={c} className="text-center py-1.5 px-1">{c}</th>
              ))}
              <th className="text-center py-1.5 px-1 font-bold">Rtg</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, i) => (
              <tr key={p.name} className="border-b border-[var(--border)]/30 hover:bg-[var(--bg-primary)]/50">
                <td className="py-1.5 px-1 text-[var(--text-secondary)]">{i + 1}</td>
                <td className="py-1.5 px-1 font-medium whitespace-nowrap">{p.name}</td>
                <td className="py-1.5 px-1 text-[var(--text-secondary)] whitespace-nowrap">{p.team}</td>
                {getStatValues(p).map((v, j) => (
                  <td key={j} className="text-center py-1.5 px-1">{v}</td>
                ))}
                <td className="text-center py-1.5 px-1 font-bold text-[var(--accent)]">{p.rating}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StandoutCard({ player }: { player: Player }) {
  return (
    <div className="bg-[var(--bg-primary)] rounded-lg p-4 border border-[var(--accent)]/20">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="font-semibold">{player.name}</span>
          <span className="ml-2">
            <PosBadge position={player.position} />
          </span>
        </div>
        <span className="text-[var(--accent)] font-bold">{player.rating}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        {player.position === "GK" ? (
          <>
            <MiniStat label="Saves" value={player.saves} />
            <MiniStat label="CS" value={player.clean_sheets} />
            <MiniStat label="Pts" value={player.total_points} />
          </>
        ) : player.position === "DEF" ? (
          <>
            <MiniStat label="CS" value={player.clean_sheets} />
            <MiniStat label="Tackles" value={player.tackles} />
            <MiniStat label="G/A" value={`${player.goals}/${player.assists}`} />
          </>
        ) : (
          <>
            <MiniStat label="Goals" value={player.goals} />
            <MiniStat label="Assists" value={player.assists} />
            <MiniStat label="xG" value={player.xg} />
          </>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-[var(--text-secondary)]">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function PosBadge({ position }: { position: string }) {
  const colors: Record<string, string> = {
    GK: "bg-[var(--yellow)]/20 text-[var(--yellow)]",
    DEF: "bg-[var(--green)]/20 text-[var(--green)]",
    MID: "bg-[var(--accent)]/20 text-[var(--accent)]",
    FWD: "bg-[var(--red)]/20 text-[var(--red)]",
  };
  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${colors[position] || ""}`}>
      {position}
    </span>
  );
}
