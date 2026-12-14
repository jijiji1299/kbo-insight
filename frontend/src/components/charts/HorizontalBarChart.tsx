import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface HorizontalBarChartProps {
  title: string;
  hint?: string;
  items: { name: string; value: number }[];
  lowerIsBetter?: boolean;
  barColor?: string;
}

export function HorizontalBarChart({
  title,
  hint,
  items,
  lowerIsBetter,
  barColor = "#0747a6",
}: HorizontalBarChartProps) {
  const data = [...items].sort((a, b) =>
    lowerIsBetter ? a.value - b.value : b.value - a.value,
  );

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={Math.max(220, data.length * 36)}>
        <BarChart layout="vertical" data={data} margin={{ left: 8, right: 16 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" />
          <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="value" fill={barColor} radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}