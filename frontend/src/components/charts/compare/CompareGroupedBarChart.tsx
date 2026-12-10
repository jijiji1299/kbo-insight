import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareGroupedBarChartProps {
  title: string;
  hint?: string;
  data: Array<Record<string, string | number>>;
  players: PlayerSlice[];
}

export function CompareGroupedBarChart({
  title,
  hint,
  data,
  players,
}: CompareGroupedBarChartProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
          <YAxis domain={[0, 100]} />
          <Tooltip />
          <Legend />
          {players.map((p) => (
            <Bar key={p.name} dataKey={p.name} name={p.name} fill={p.color} radius={3} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}