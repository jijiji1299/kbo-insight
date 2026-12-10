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
import { CHART_COLORS } from "@/components/charts/chartTheme";

interface ButterflyChartProps {
  title: string;
  hint?: string;
  nameA: string;
  nameB: string;
  data: {
    metric: string;
    left: number;
    right: number;
    leftLabel: string;
    rightLabel: string;
  }[];
}

export function ButterflyChart({ title, hint, nameA, nameB, data }: ButterflyChartProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={Math.max(280, data.length * 40)}>
        <BarChart layout="vertical" data={data} margin={{ left: 8, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" domain={["dataMin", "dataMax"]} />
          <YAxis type="category" dataKey="metric" width={56} tick={{ fontSize: 11 }} />
          <Tooltip
            formatter={(v: number, key: string, item) => {
              const p = item?.payload as (typeof data)[0];
              if (key === "left") return [p.leftLabel, nameA];
              if (key === "right") return [p.rightLabel, nameB];
              return [v, key];
            }}
          />
          <Legend />
          <Bar dataKey="left" name={nameA} fill={CHART_COLORS.primary} radius={4} />
          <Bar dataKey="right" name={nameB} fill={CHART_COLORS.secondary} radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}