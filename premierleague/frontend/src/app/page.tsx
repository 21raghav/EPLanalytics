"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchAPI, type Standing } from "@/lib/api";

type Direction = "editorial" | "night" | "broadcast";

const directions: { id: Direction; label: string; note: string }[] = [
  { id: "editorial", label: "Editorial lab", note: "Story-led analytics" },
  { id: "night", label: "Night match center", note: "Live and luminous" },
  { id: "broadcast", label: "Broadcast room", note: "Fast match intelligence" },
];

const fallbackRows = [
  ["Arsenal", "28", "65", "+31"], ["Liverpool", "28", "63", "+28"], ["Man City", "28", "59", "+24"], ["Chelsea", "28", "52", "+16"], ["Newcastle", "28", "49", "+11"],
];

function Sparkline({ tone = "lime" }: { tone?: "lime" | "pink" | "cyan" }) {
  return <div className={`sparkline sparkline-${tone}`} aria-label="Trend chart" role="img"><span /><span /><span /><span /><span /><span /><span /></div>;
}

function Metric({ label, value, detail, tone = "lime" }: { label: string; value: string; detail: string; tone?: "lime" | "pink" | "cyan" }) {
  return <div className={`metric metric-${tone}`}><div className="eyebrow">{label}</div><div className="metric-value">{value}</div><div className="metric-detail">{detail}</div></div>;
}

function EditorialView({ standings }: { standings: Standing[] }) {
  const rows = standings.length ? standings.slice(0, 5).map((s) => [s.team, String(s.played), String(s.points), s.gd > 0 ? `+${s.gd}` : String(s.gd)]) : fallbackRows;
  return <div className="prototype-grid editorial-grid">
    <section className="hero-panel editorial-hero"><div className="hero-kicker"><span className="live-dot" /> EPL ANALYTICS / 25—26</div><h1>Read the<br /><em>match</em> before it happens.</h1><p>Model-led football intelligence for the details hiding beneath the scoreline.</p><div className="hero-actions"><Link href="/predictions" className="primary-button">Open predictions <span>↗</span></Link><button className="text-button">View methodology <span>→</span></button></div><div className="hero-foot"><span>Last model refresh</span><strong>Today, 09:42 UTC</strong><span className="confidence">98.6% data confidence</span></div></section>
    <section className="feature-panel prediction-feature"><div className="panel-top"><span className="eyebrow">Featured fixture / Matchday 29</span><span className="date-mark">SAT 15 MAR</span></div><div className="fixture-line"><div><span className="club-mark">ARS</span><strong>Arsenal</strong></div><span className="versus">vs</span><div className="away-club"><span className="club-mark dark-mark">CHE</span><strong>Chelsea</strong></div></div><div className="probability-row"><div><span>ARSENAL WIN</span><b>58%</b></div><div><span>DRAW</span><b>24%</b></div><div><span>CHELSEA WIN</span><b>18%</b></div></div><div className="probability-track"><i /><i /><i /></div><div className="feature-footer"><span>Expected score</span><strong>2.1 — 0.9</strong><span className="pill">Model v4.2</span></div></section>
    <section className="metrics-row"><Metric label="Model accuracy" value="71.4%" detail="+4.2% vs last season" /><Metric label="Goals forecast" value="2.84" detail="League average 2.71" tone="pink" /><Metric label="Form leader" value="ARS" detail="8 wins in last 10" tone="cyan" /></section>
    <section className="table-panel standings-panel"><div className="panel-heading"><div><span className="eyebrow">The table / 25—26</span><h2>Title race, in focus</h2></div><Link href="/gameweek" className="subtle-link">Full standings →</Link></div><table><thead><tr><th>#</th><th>Club</th><th>MP</th><th>PTS</th><th>GD</th><th>FORM</th></tr></thead><tbody>{rows.map((row, i) => <tr key={row[0]}><td className="rank">0{i + 1}</td><td><span className="mini-crest">{row[0].slice(0, 2).toUpperCase()}</span>{row[0]}</td><td>{row[1]}</td><td className="strong-cell">{row[2]}</td><td>{row[3]}</td><td><Sparkline tone={i === 1 ? "pink" : "lime"} /></td></tr>)}</tbody></table></section>
    <section className="insight-panel"><div className="eyebrow">Signal of the week</div><h2>Arsenal&apos;s press is creating 0.42 more xG per match than last season.</h2><p>That&apos;s the biggest tactical shift among the current top four.</p><div className="insight-chart"><div className="chart-line" /><span className="chart-label label-a">2024—25</span><span className="chart-label label-b">2025—26</span></div></section>
  </div>;
}

function NightView() { return <div className="prototype-grid night-grid"><section className="night-scoreboard"><div className="night-top"><span><i className="live-dot" /> LIVE MODEL ROOM</span><span>MD 29 / 20:00</span></div><div className="night-title"><div><span className="night-crest">ARS</span><strong>Arsenal</strong></div><div className="night-score">2 <small>—</small> 1</div><div className="away-club"><span className="night-crest blue">CHE</span><strong>Chelsea</strong></div></div><div className="night-events"><span>23&apos; Saka <b>●</b></span><span>HT · 2.1 xG</span><span>61&apos; Palmer <b className="blue-dot">●</b></span></div></section><section className="night-rail"><div className="eyebrow">LIVE PULSE</div><div className="pulse-number">72<span>/100</span></div><p>Arsenal controlling the second phase.</p><div className="pulse-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><div className="night-stat"><span>Possession</span><b>57%</b></div><div className="night-stat"><span>Shots on target</span><b>6 — 3</b></div></section><section className="night-card momentum-card"><div className="panel-heading"><div><span className="eyebrow">Momentum</span><h2>Pressure map</h2></div><span className="status-chip">ARS +18</span></div><div className="momentum-chart"><div className="momentum-fill" /><div className="momentum-line" /><span>0&apos;</span><span>45&apos;</span><span>90&apos;</span></div><div className="legend"><span>Arsenal pressure</span><span>Chelsea pressure</span></div></section><section className="night-card"><div className="eyebrow">NEXT FIXTURES</div><div className="next-fixture"><span>ARS</span><strong>vs</strong><span>AVL</span><time>Sat 22 Mar</time></div><div className="next-fixture"><span>CHE</span><strong>vs</strong><span>NEW</span><time>Sun 23 Mar</time></div></section></div>; }

function BroadcastView() { return <div className="prototype-grid broadcast-grid"><section className="broadcast-header"><div><span className="eyebrow">EPL ANALYTICS / BROADCAST DESK</span><h1>Matchday <span>29</span></h1></div><div className="desk-clock">15:42:08<br /><small>London / UTC+0</small></div></section><section className="ticker"><span className="ticker-live">● LIVE</span><strong>ARS 2</strong> CHE 1 <span>HT</span><i /> <strong>LIV</strong> 3 WOL 0 <span>FT</span><i /> NEW 1 MCI 1 <span>64&apos;</span></section><section className="broadcast-main"><div className="match-list"><div className="broadcast-label">MATCH CENTRE <span>3 LIVE</span></div>{[["ARS","CHE","2","1","64&apos;"],["LIV","WOL","3","0","FT"],["NEW","MCI","1","1","52&apos;"],["TOT","AVL","0","0","23&apos;"]].map((m, i) => <div className={`broadcast-match ${i === 0 ? "selected" : ""}`} key={m[0]}><b>{m[4]}</b><span>{m[0]}</span><strong>{m[2]}</strong><em>—</em><strong>{m[3]}</strong><span>{m[1]}</span><small>{i === 1 ? "FINAL" : "LIVE"}</small></div>)}</div><div className="broadcast-analysis"><div className="broadcast-label">LIVE ANALYSIS <span>ARS v CHE</span></div><h2>Arsenal are winning the wide overload.</h2><p>Our model sees a 63% probability of the next goal coming from the home side.</p><div className="analysis-bars"><div><span>ARSENAL</span><b style={{ width: "63%" }} /></div><div><span>CHELSEA</span><b style={{ width: "37%" }} /></div></div><div className="analysis-grid"><Metric label="xG" value="2.1 — 0.9" detail="+1.2 Arsenal" /><Metric label="Final third" value="18 — 9" detail="entries" tone="cyan" /></div></div></section></div>; }

export default function Dashboard() {
  const [direction, setDirection] = useState<Direction>("editorial");
  const [standings, setStandings] = useState<Standing[]>([]);
  useEffect(() => { fetchAPI<{ standings: Standing[] }>("/standings_with_form", { season: "2025-26" }).then((d) => setStandings(d.standings)).catch(() => {}); }, []);
  const active = useMemo(() => directions.find((item) => item.id === direction)!, [direction]);
  return <div className={`prototype-shell direction-${direction}`}><header className="prototype-nav"><div className="prototype-brand"><span className="brand-stamp">PL</span><span><b>EPL</b><small>ANALYTICS</small></span></div><div className="prototype-switcher" role="tablist" aria-label="Prototype directions">{directions.map((item) => <button key={item.id} className={direction === item.id ? "selected" : ""} onClick={() => setDirection(item.id)} role="tab" aria-selected={direction === item.id}><span>{item.label}</span><small>{item.note}</small></button>)}</div><div className="prototype-meta"><span>SEASON <b>25—26</b></span><span className="live-dot" /> <span>DATA LIVE</span></div></header><div className="prototype-context"><span className="eyebrow">Prototype {directions.findIndex((item) => item.id === direction) + 1} of 3</span><span>{active.note} / Choose a direction to explore</span></div>{direction === "editorial" && <EditorialView standings={standings} />}{direction === "night" && <NightView />}{direction === "broadcast" && <BroadcastView />}</div>;
}
