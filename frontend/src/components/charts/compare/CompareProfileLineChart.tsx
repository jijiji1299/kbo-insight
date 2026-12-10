import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareProfileLineChartProps {
  title: string;
  hint?: string;
  data: Array<Record<string, string | number>>;
  players: PlayerSlice[];
}

export function CompareProfileLineChart({
  title,
  hint,
  data,
  players,
}: CompareProfileLineChartProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
          <YAxis domain={[0, 100]} label={{ value: "0–100", angle: -90, position: "insideLeft" }} />
          <Tooltip
            formatter={(v: number, name: string) => [`${v}`, name]}
            labelFormatter={(l) => `지표: ${l}`}
          />
          <Legend />
          {players.map((p) => (
            <Line
              key={p.name}
              type="monotone"
              dataKey={p.name}
              name={p.name}
              stroke={p.color}
              strokeWidth={2}
              dot={{ r: 4 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}