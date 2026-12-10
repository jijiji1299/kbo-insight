import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareClevelandDotChartProps<T extends { player_name: string }> {
  title: string;
  hint?: string;
  players: T[];
  metrics: CompareMetricDef<T>[];
  slices: PlayerSlice[];
}

const W = 640;
const ROW_H = 32;
const PAD = { left: 88, right: 24, top: 16, bottom: 16 };

export function CompareClevelandDotChart<T extends { player_name: string }>({
  title,
  hint,
  players,
  metrics,
  slices,
}: CompareClevelandDotChartProps<T>) {
  const H = PAD.top + PAD.bottom + metrics.length * ROW_H;
  const innerW = W - PAD.left - PAD.right;

  const rows = metrics.map((m) => {
    const rawValues = players.map((p) => m.getValue(p));
    const finite = rawValues.filter((v): v is number => v != null && Number.isFinite(v));
    const min = finite.length ? Math.min(...finite) : 0;
    const max = finite.length ? Math.max(...finite) : 1;
    const span = max - min || 1;
    const dots = players.map((p, pi) => {
      const raw = m.getValue(p);
      const x =
        raw != null && Number.isFinite(raw)
          ? PAD.left + ((raw - min) / span) * innerW
          : PAD.left;
      return {
        name: p.player_name,
        color: slices[pi]?.color ?? "#0747a6",
        x,
        label: m.format(raw),
      };
    });
    return { label: m.label, min, max, dots };
  });

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <svg className="parallel-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        {rows.map((row, ri) => {
          const y = PAD.top + ri * ROW_H + ROW_H / 2;
          return (
            <g key={row.label}>
              <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#333">
                {row.label}
              </text>
              <line
                x1={PAD.left}
                y1={y}
                x2={PAD.left + innerW}
                y2={y}
                stroke="#dce4ec"
                strokeWidth={2}
              />
              {row.dots.map((d) => (
                <g key={d.name}>
                  <title>{`${d.name}: ${d.label}`}</title>
                  <circle cx={d.x} cy={y} r={6} fill={d.color} />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      <ul className="parallel-chart__legend">
        {slices.map((s) => (
          <li key={s.name}>
            <span className="parallel-chart__swatch" style={{ background: s.color }} />
            {s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}