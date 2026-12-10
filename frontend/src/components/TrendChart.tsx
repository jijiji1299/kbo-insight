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
import type { TrendPoint } from "@/types/batting";
import { toNum } from "@/utils/format";

export type TrendMetricKey = "avg" | "hr" | "gpa" | "xr" | "isop";

const METRIC_OPTS: { key: TrendMetricKey; label: string; axis: "rate" | "count" }[] = [
  { key: "avg", label: "타율", axis: "rate" },
  { key: "hr", label: "홈런", axis: "count" },
  { key: "gpa", label: "GPA", axis: "rate" },
  { key: "xr", label: "XR", axis: "count" },
  { key: "isop", label: "ISOP", axis: "rate" },
];

interface TrendChartProps {
  trends: TrendPoint[];
  active: TrendMetricKey;
  onActiveChange: (k: TrendMetricKey) => void;
}

export function TrendChart({ trends, active, onActiveChange }: TrendChartProps) {
  const data = trends.map((t) => ({
    year: t.season_year,
    avg: toNum(t.avg),
    hr: t.hr,
    gpa: toNum(t.gpa),
    xr: toNum(t.xr),
    isop: toNum(t.isop),
  }));

  const meta = METRIC_OPTS.find((m) => m.key === active)!;

  return (
    <div className="chart-box">
      <div className="toolbar">
        {METRIC_OPTS.map((m) => (
          <button
            key={m.key}
            type="button"
            className={m.key === active ? "" : "secondary"}
            onClick={() => onActiveChange(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis domain={meta.axis === "count" ? ["auto", "auto"] : [0, 1]} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey={active} name={meta.label} stroke="#0747a6" strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}