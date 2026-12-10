import {
  Legend,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { NormalizedCell } from "@/components/compare/normalizeCompare";

interface CompareRadialBarChartProps {
  title: string;
  hint?: string;
  players: { name: string; color: string }[];
  cells: NormalizedCell[];
}

export function CompareRadialBarChart({
  title,
  hint,
  players,
  cells,
}: CompareRadialBarChartProps) {
  const data = players.flatMap((p) =>
    cells
      .filter((c) => c.playerName === p.name && c.norm != null)
      .map((c) => ({
        name: `${p.name} · ${c.metricLabel}`,
        player: p.name,
        value: c.norm ?? 0,
        fill: p.color,
      })),
  );

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={380}>
        <RadialBarChart
          innerRadius="18%"
          outerRadius="95%"
          data={data}
          startAngle={180}
          endAngle={0}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" background />
          <Tooltip />
          <Legend />
        </RadialBarChart>
      </ResponsiveContainer>
    </div>
  );
}