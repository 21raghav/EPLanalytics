"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { fetchAPI, postAPI } from "@/lib/api";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/gameweek", label: "Gameweek" },
  { href: "/players", label: "Players" },
  { href: "/predictions", label: "Predictions" },
  { href: "/matches", label: "Matches" },
];

interface RefreshState {
  last_refresh: string | null;
  last_match_count: number;
  last_player_count: number;
  is_refreshing: boolean;
  last_error: string | null;
  next_scheduled: string | null;
  auto_enabled: boolean;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Navbar() {
  const pathname = usePathname();
  const [status, setStatus] = useState<RefreshState | null>(null);
  const [showPanel, setShowPanel] = useState(false);

  const poll = useCallback(() => {
    fetchAPI<RefreshState>("/refresh/status").then(setStatus).catch(() => {});
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 30_000); // poll every 30s
    return () => clearInterval(id);
  }, [poll]);

  const triggerRefresh = () => {
    postAPI<{ status: string }>("/refresh/trigger").then(() => {
      setStatus((s) => (s ? { ...s, is_refreshing: true } : s));
      // poll faster while refreshing
      const id = setInterval(() => {
        fetchAPI<RefreshState>("/refresh/status").then((s) => {
          setStatus(s);
          if (!s.is_refreshing) clearInterval(id);
        });
      }, 3_000);
    });
  };

  return (
    <nav className="border-b border-[var(--border)] bg-[var(--bg-secondary)]">
      <div className="max-w-7xl mx-auto px-4 flex items-center h-16 gap-8">
        <Link href="/" className="text-xl font-bold text-[var(--accent)]">
          ⚽ PL Analytics
        </Link>
        <div className="flex gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                (link.href === "/" ? pathname === "/" : pathname.startsWith(link.href))
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-primary)]"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Live Status Indicator */}
        <div className="ml-auto relative">
          <button
            onClick={() => setShowPanel(!showPanel)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[var(--bg-primary)] transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                status?.is_refreshing
                  ? "bg-[var(--yellow)] animate-pulse"
                  : status?.last_error
                    ? "bg-[var(--red)]"
                    : "bg-[var(--green)]"
              }`}
            />
            <span className="text-[var(--text-secondary)]">
              {status?.is_refreshing
                ? "Updating..."
                : status?.last_refresh
                  ? `Updated ${timeAgo(status.last_refresh)}`
                  : "Loading..."}
            </span>
          </button>

          {showPanel && status && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-4 shadow-xl z-50">
              <h4 className="text-sm font-semibold mb-3">Data Status</h4>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Last refresh</span>
                  <span>
                    {status.last_refresh
                      ? new Date(status.last_refresh).toLocaleString()
                      : "Never"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Match rows</span>
                  <span>{status.last_match_count.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Player rows</span>
                  <span>{status.last_player_count.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Next auto-refresh</span>
                  <span>
                    {status.next_scheduled
                      ? new Date(status.next_scheduled).toLocaleTimeString()
                      : "—"}
                  </span>
                </div>
                {status.last_error && (
                  <div className="text-[var(--red)] mt-1">Error: {status.last_error}</div>
                )}
              </div>

              <button
                onClick={triggerRefresh}
                disabled={status.is_refreshing}
                className={`mt-3 w-full py-2 rounded-lg text-xs font-medium transition-colors ${
                  status.is_refreshing
                    ? "bg-[var(--bg-secondary)] text-[var(--text-secondary)] cursor-not-allowed"
                    : "bg-[var(--accent)] text-white hover:opacity-90"
                }`}
              >
                {status.is_refreshing ? "Refreshing..." : "Refresh Now"}
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
