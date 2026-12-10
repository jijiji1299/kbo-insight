import { CHART_COLORS } from "@/components/charts/chartTheme";

interface CompareDumbbellChartProps {
  title: string;
  hint?: string;
  nameA: string;
  nameB: string;
  data: { metric: string; a: number; b: number; aLabel: string; bLabel: string }[];
}

const W = 640;
const ROW_H = 36;
const PAD = { left: 72, right: 24, top: 16, bottom: 16 };

export function CompareDumbbellChart({
  title,
  hint,
  nameA,
  nameB,
  data,
}: CompareDumbbellChartProps) {
  const H = PAD.top + PAD.bottom + data.length * ROW_H;
  const innerW = W - PAD.left - PAD.right;
  const xAt = (v: number) => PAD.left + (v / 100) * innerW;

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <svg className="parallel-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        {data.map((row, i) => {
          const y = PAD.top + i * ROW_H + ROW_H / 2;
          const xa = xAt(row.a);
          const xb = xAt(row.b);
          return (
            <g key={row.metric}>
              <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize={11}>
                {row.metric}
              </text>
              <line x1={xa} y1={y} x2={xb} y2={y} stroke="#9aa8b5" strokeWidth={2} />
              <circle cx={xa} cy={y} r={7} fill={CHART_COLORS.primary}>
                <title>{`${nameA}: ${row.aLabel}`}</title>
              </circle>
              <circle cx={xb} cy={y} r={7} fill={CHART_COLORS.secondary}>
                <title>{`${nameB}: ${row.bLabel}`}</title>
              </circle>
            </g>
          );
        })}
      </svg>
      <ul className="parallel-chart__legend">
        <li>
          <span className="parallel-chart__swatch" style={{ background: CHART_COLORS.primary }} />
          {nameA}
        </li>
        <li>
          <span className="parallel-chart__swatch" style={{ background: CHART_COLORS.secondary }} />
          {nameB}
        </li>
      </ul>
    </div>
  );
}