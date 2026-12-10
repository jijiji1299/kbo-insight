interface ParallelCoordinatesChartProps {
  title: string;
  hint?: string;
  metricLabels: string[];
  series: Array<{ name: string; color: string; values: (number | null)[] }>;
}

const W = 640;
const H = 280;
const PAD = { top: 24, right: 16, bottom: 36, left: 16 };

export function ParallelCoordinatesChart({
  title,
  hint,
  metricLabels,
  series,
}: ParallelCoordinatesChartProps) {
  const n = metricLabels.length;
  if (n === 0) return null;

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const xAt = (i: number) => PAD.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const yAt = (v: number) => PAD.top + innerH - (v / 100) * innerH;

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <svg className="parallel-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        {metricLabels.map((label, i) => (
          <g key={label}>
            <line
              x1={xAt(i)}
              y1={PAD.top}
              x2={xAt(i)}
              y2={PAD.top + innerH}
              stroke="#dce4ec"
              strokeWidth={1}
            />
            <text
              x={xAt(i)}
              y={H - 8}
              textAnchor="middle"
              fontSize={10}
              fill="#5c6b7a"
            >
              {label}
            </text>
          </g>
        ))}
        {[0, 50, 100].map((tick) => (
          <text
            key={tick}
            x={PAD.left - 4}
            y={yAt(tick) + 3}
            textAnchor="end"
            fontSize={9}
            fill="#9aa8b5"
          >
            {tick}
          </text>
        ))}
        {series.map((s) => {
          const pts = s.values
            .map((v, i) => (v != null ? `${xAt(i)},${yAt(v)}` : null))
            .filter(Boolean)
            .join(" ");
          if (!pts) return null;
          return (
            <polyline
              key={s.name}
              points={pts}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              opacity={0.85}
            />
          );
        })}
        {series.map((s) =>
          s.values.map((v, i) =>
            v != null ? (
              <circle key={`${s.name}-${i}`} cx={xAt(i)} cy={yAt(v)} r={3} fill={s.color} />
            ) : null,
          ),
        )}
      </svg>
      <ul className="parallel-chart__legend">
        {series.map((s) => (
          <li key={s.name}>
            <span className="parallel-chart__swatch" style={{ background: s.color }} />
            {s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}