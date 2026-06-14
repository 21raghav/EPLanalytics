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
    <nav className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-secondary)]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 flex items-center h-16 gap-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="pl-gradient grid place-items-center w-9 h-9 rounded-xl text-white font-display font-extrabold text-lg shadow-lg shadow-[var(--accent)]/30">
            PL
          </span>
          <span className="font-display font-bold text-lg leading-none hidden sm:block">
            Analytics
          </span>
        </Link>
        <div className="flex gap-1 overflow-x-auto">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "text-white"
                    : "text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-elevated)]"
                }`}
              >
                {link.label}
                {active && (
                  <span className="pl-gradient absolute left-3 right-3 -bottom-[1px] h-[3px] rounded-full" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Live Status Indicator */}
        <div className="ml-auto relative shrink-0">
          <button
            onClick={() => setShowPanel(!showPanel)}
            className="flex items-center gap-2 px-3 py-1.5 pl-chip text-xs font-medium hover:border-[var(--accent)] transition-colors"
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
