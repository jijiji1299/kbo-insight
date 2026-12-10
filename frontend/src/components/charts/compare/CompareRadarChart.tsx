import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareRadarChartProps {
  title: string;
  hint?: string;
  data: Record<string, string | number>[];
  players: PlayerSlice[];
}

export function CompareRadarChart({ title, hint, data, players }: CompareRadarChartProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={340}>
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%">
          <PolarGrid />
          <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} />
          <Tooltip formatter={(v: number) => [`${v}`, "정규화"]} />
          <Legend />
          {players.map((p) => (
            <Radar
              key={p.name}
              name={p.name}
              dataKey={p.name}
              stroke={p.color}
              fill={p.color}
              fillOpacity={0.2}
              strokeWidth={2}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}