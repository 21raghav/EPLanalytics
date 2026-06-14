"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fetchAPI } from "@/lib/api";

interface Fixture {
  date: string;
  time: string;
  home_team: string;
  away_team: string;
  event: number | null;
}

function formatDate(date: string, time: string) {
  const d = new Date(`${date}T${time}:00Z`);
  const now = new Date();
  const diffDays = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export default function UpcomingBar() {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAPI<{ fixtures: Fixture[] }>("/upcoming")
      .then((d) => setFixtures(d.fixtures.slice(0, 60)))
      .catch(() => {});
  }, []);

  // Auto-scroll loop
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || fixtures.length === 0) return;
    let animId: number;
    let paused = false;

    const step = () => {
      if (!paused && el) {
        el.scrollLeft += 0.5;
        // Reset to start when we've scrolled past the first set
        if (el.scrollLeft >= el.scrollWidth / 2) {
          el.scrollLeft = 0;
        }
      }
      animId = requestAnimationFrame(step);
    };
    animId = requestAnimationFrame(step);

    el.addEventListener("mouseenter", () => { paused = true; });
    el.addEventListener("mouseleave", () => { paused = false; });

    return () => cancelAnimationFrame(animId);
  }, [fixtures]);

  if (fixtures.length === 0) return null;

  // Duplicate fixtures to create seamless loop
  const doubled = [...fixtures, ...fixtures];

  return (
    <div className="border-b border-[var(--border)] bg-[var(--bg-secondary)] overflow-hidden flex items-stretch">
      <div className="pl-gradient flex items-center gap-1.5 px-4 shrink-0 z-10">
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span className="text-[11px] font-display font-bold uppercase tracking-widest text-white">
          Upcoming
        </span>
      </div>
      <div
        ref={scrollRef}
        className="flex items-center gap-0 overflow-x-hidden whitespace-nowrap flex-1"
        style={{ scrollbarWidth: "none" }}
      >
        {doubled.map((f, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 px-5 py-2 border-r border-[var(--border)] shrink-0 hover:bg-[var(--bg-elevated)] transition-colors group"
          >
            {f.event !== null && (
              <span className="text-[10px] font-bold text-[var(--cyan)] uppercase tracking-wide tabular">
                GW{f.event}
              </span>
            )}
            <Link
              href={`/teams/${encodeURIComponent(f.home_team)}`}
              className="text-sm font-semibold group-hover:text-[var(--accent)] transition-colors"
            >
              {f.home_team}
            </Link>
            <span className="text-[11px] text-[var(--text-secondary)] font-medium">v</span>
            <Link
              href={`/teams/${encodeURIComponent(f.away_team)}`}
              className="text-sm font-semibold group-hover:text-[var(--accent)] transition-colors"
            >
              {f.away_team}
            </Link>
            <span className="text-[11px] text-[var(--text-secondary)] pl-chip px-2 py-0.5">
              {formatDate(f.date, f.time)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
