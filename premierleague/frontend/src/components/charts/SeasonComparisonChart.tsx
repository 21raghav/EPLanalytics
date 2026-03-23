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
import type { SeasonPointsResponse } from "@/lib/api";

const COLORS = ["#8b5cf6", "#22c55e", "#ef4444", "#eab308", "#3b82f6"];

interface Props {
  data: SeasonPointsResponse;
}

export default function SeasonComparisonChart({ data }: Props) {
  const seasons = Object.keys(data.seasons);
  if (seasons.length === 0) return null;

  const maxMatches = Math.max(...seasons.map((s) => data.seasons[s].length));
  const chartData = Array.from({ length: maxMatches }, (_, i) => {
    const point: Record<string, number | string> = { match: i + 1 };
    for (const s of seasons) {
      const entry = data.seasons[s]?.[i];
      if (entry) point[s] = entry.points;
    }
    return point;
  });

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="match" stroke="#94a3b8" fontSize={12} label={{ value: "Match", position: "insideBottom", offset: -2, fill: "#94a3b8" }} />
          <YAxis stroke="#94a3b8" fontSize={12} label={{ value: "Points", angle: -90, position: "insideLeft", fill: "#94a3b8" }} />
          <Tooltip
            contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
            labelStyle={{ color: "#94a3b8" }}
            labelFormatter={(v) => `Match ${v}`}
          />
          <Legend wrapperStyle={{ paddingTop: "10px" }} />
          {seasons.map((s, i) => (
            <Line
              key={s}
              type="monotone"
              dataKey={s}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
              name={s}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
