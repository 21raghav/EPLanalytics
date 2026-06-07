"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

interface Props {
  homeWin: number;
  draw: number;
  awayWin: number;
  homeTeam: string;
  awayTeam: string;
}

export default function ConfidenceGauge({ homeWin, draw, awayWin, homeTeam, awayTeam }: Props) {
  const data = [
    { name: `${homeTeam} Win`, value: Math.round(homeWin * 1000) / 10 },
    { name: "Draw", value: Math.round(draw * 1000) / 10 },
    { name: `${awayTeam} Win`, value: Math.round(awayWin * 1000) / 10 },
  ];

  const COLORS = ["#22c55e", "#eab308", "#ef4444"];

  return (
    <div className="w-full">
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
              label={({ name, value }) => `${name}: ${value}%`}
              labelLine={true}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
              itemStyle={{ color: "#f8fafc" }}
              formatter={(value) => `${value}%`}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-6 text-xs mt-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i] }} />
            <span className="text-[var(--text-secondary)]">{d.name}</span>
            <span className="font-semibold text-white">{d.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
