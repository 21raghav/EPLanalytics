"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { XGTrendPoint } from "@/lib/api";

interface Props {
  data: XGTrendPoint[];
  team: string;
}

export default function XGTrendChart({ data, team }: Props) {
  const chartData = data.map((d, i) => ({
    match: i + 1,
    round: d.round,
    "Goals": d.cum_gf,
    "xG": d.cum_xg,
    "Goals Against": d.cum_ga,
    "xGC": d.cum_xgc,
    opponent: d.opponent,
    result: d.result,
  }));

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="match" stroke="#94a3b8" fontSize={12} label={{ value: "Match", position: "insideBottom", offset: -2, fill: "#94a3b8" }} />
          <YAxis stroke="#94a3b8" fontSize={12} />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
            labelStyle={{ color: "#94a3b8" }}
            itemStyle={{ color: "#f8fafc" }}
            labelFormatter={(v) => {
              const d = chartData[v - 1];
              return d ? `${d.round} vs ${d.opponent} (${d.result})` : `Match ${v}`;
            }}
          />
          <Legend wrapperStyle={{ paddingTop: "10px" }} />
          <Line type="monotone" dataKey="Goals" stroke="#22c55e" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="xG" stroke="#22c55e" strokeWidth={2} strokeDasharray="5 5" dot={false} />
          <Line type="monotone" dataKey="Goals Against" stroke="#ef4444" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="xGC" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
