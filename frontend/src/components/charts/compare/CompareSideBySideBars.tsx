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
import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import { CHART_COLORS } from "@/components/charts/chartTheme";

interface CompareSideBySideBarsProps<T> {
  title: string;
  hint?: string;
  players: [T, T];
  names: [string, string];
  metrics: CompareMetricDef<T>[];
  colors?: [string, string];
}

export function CompareSideBySideBars<T>({
  title,
  hint,
  players,
  names,
  metrics,
  colors,
}: CompareSideBySideBarsProps<T>) {
  const [colorA, colorB] = colors ?? [CHART_COLORS.primary, CHART_COLORS.secondary];
  const data = metrics.map((m) => ({
    metric: m.label,
    [names[0]]: m.getValue(players[0]) ?? 0,
    [names[1]]: m.getValue(players[1]) ?? 0,
    [`${names[0]}_fmt`]: m.format(m.getValue(players[0])),
    [`${names[1]}_fmt`]: m.format(m.getValue(players[1])),
  }));

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={Math.max(280, metrics.length * 36)}>
        <BarChart layout="vertical" data={data} margin={{ left: 4, right: 16 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" />
          <YAxis type="category" dataKey="metric" width={56} tick={{ fontSize: 11 }} />
          <Tooltip
            formatter={(_v: number, key: string, item) => {
              const p = item?.payload as Record<string, string>;
              const fmt = p[`${key}_fmt`];
              return [fmt ?? _v, key];
            }}
          />
          <Legend />
          <Bar dataKey={names[0]} name={names[0]} fill={colorA} radius={4} />
          <Bar dataKey={names[1]} name={names[1]} fill={colorB} radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}