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

export interface LineSeriesConfig {
  key: string;
  name: string;
  color: string;
}

interface MetricLineChartProps {
  title: string;
  data: Record<string, string | number | null>[];
  series: LineSeriesConfig[];
  height?: number;
  hint?: string;
  /** 그리드 안에 넣을 때 바깥 여백 제거 */
  compact?: boolean;
  /** 시리즈별 min–max를 0–100으로 맞춤. 툴팁에는 원본 값 표시 */
  normalize?: boolean;
}

type ChartRow = Record<string, string | number | null> & {
  _raw?: Record<string, number | null>;
};

function normTo100(value: number | null, min: number, span: number): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  if (span <= 0) return 50;
  return ((value - min) / span) * 100;
}

function buildNormalizedData(
  data: Record<string, string | number | null>[],
  series: LineSeriesConfig[],
): ChartRow[] {
  const ranges = new Map<string, { min: number; span: number }>();
  for (const s of series) {
    const vals = data
      .map((row) => row[s.key])
      .map((v) => (typeof v === "number" ? v : v != null ? Number(v) : null))
      .filter((v): v is number => v != null && Number.isFinite(v));
    const min = vals.length ? Math.min(...vals) : 0;
    const max = vals.length ? Math.max(...vals) : 0;
    ranges.set(s.key, { min, span: max - min });
  }

  return data.map((row) => {
    const raw: Record<string, number | null> = {};
    const out: ChartRow = { year: row.year };
    for (const s of series) {
      const cell = row[s.key];
      const parsed =
        typeof cell === "number" ? cell : cell != null && cell !== "" ? Number(cell) : NaN;
      const num = Number.isFinite(parsed) ? parsed : null;
      raw[s.key] = num;
      const range = ranges.get(s.key)!;
      out[s.key] = normTo100(num, range.min, range.span);
    }
    out._raw = raw;
    return out;
  });
}

function NormalizedTooltip({
  active,
  payload,
  label,
  series,
}: {
  active?: boolean;
  payload?: { payload?: ChartRow }[];
  label?: string | number;
  series: LineSeriesConfig[];
}) {
  if (!active || !payload?.length) return null;
  const raw = (payload[0]?.payload as ChartRow | undefined)?._raw;
  return (
    <div className="chart-tooltip">
      <div>시즌: {label}</div>
      {series.map((s) => {
        const actual = raw?.[s.key];
        return (
          <div key={s.key} style={{ color: s.color }}>
            {s.name}: {actual != null && Number.isFinite(actual) ? actual.toFixed(2) : "—"}
          </div>
        );
      })}
    </div>
  );
}

export function MetricLineChart({
  title,
  data,
  series,
  height = 280,
  hint,
  compact,
  normalize,
}: MetricLineChartProps) {
  const chartData = normalize ? buildNormalizedData(data, series) : data;
  const boxClass = compact ? "chart-box chart-box--compact" : "chart-box";

  return (
    <div className={boxClass}>
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis domain={normalize ? [0, 100] : undefined} tickFormatter={normalize ? (v) => `${v}` : undefined} />
          <Tooltip content={normalize ? <NormalizedTooltip series={series} /> : undefined} />
          <Legend />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}