import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DualAxisTrendChartProps {
  title: string;
  hint?: string;
  data: { year: number; IP: number | null; ERA: number | null }[];
}

export function DualAxisTrendChart({ title, hint, data }: DualAxisTrendChartProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis yAxisId="left" orientation="left" />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="IP" name="IP" fill="#90caf9" />
          <Line yAxisId="right" type="monotone" dataKey="ERA" name="ERA" stroke="#c62828" strokeWidth={2} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}