import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface LegendTeam {
  name: string;
  color: string;
}

interface CompareClevelandDotChartProps<T extends { player_name: string; team_name?: string }> {
  title: string;
  hint?: string;
  className?: string;
  players: T[];
  metrics: CompareMetricDef<T>[];
  /** @deprecated prefer getPlayerColor + legendTeams */
  slices?: PlayerSlice[];
  legendTeams?: LegendTeam[];
  getPlayerColor?: (player: T) => string;
  getPlayerLabel?: (player: T) => string;
}

const VIEW_W = 960;
const ROW_H = 32;
const PAD = { left: 96, right: 24, top: 16, bottom: 16 };
const OVERLAP_PX = 10;

function colorFor<T extends { player_name: string; team_name?: string }>(
  player: T,
  pi: number,
  slices: PlayerSlice[] | undefined,
  getPlayerColor: ((player: T) => string) | undefined,
): string {
  if (getPlayerColor) return getPlayerColor(player);
  return slices?.[pi]?.color ?? "#0747a6";
}

export function CompareClevelandDotChart<T extends { player_name: string; team_name?: string }>({
  title,
  hint,
  className,
  players,
  metrics,
  slices,
  legendTeams,
  getPlayerColor,
  getPlayerLabel,
}: CompareClevelandDotChartProps<T>) {
  const H = PAD.top + PAD.bottom + metrics.length * ROW_H;
  const innerW = VIEW_W - PAD.left - PAD.right;

  const labelOf = (p: T) => (getPlayerLabel ? getPlayerLabel(p) : p.player_name);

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
        key: `${labelOf(p)}-${pi}`,
        name: labelOf(p),
        color: colorFor(p, pi, slices, getPlayerColor),
        x,
        label: m.format(raw),
        team: p.team_name ?? "",
      };
    });

    const sorted = [...dots].sort((a, b) => a.x - b.x);
    const yOffset = new Map<string, number>();
    for (let i = 0; i < sorted.length; i++) {
      let off = 0;
      if (i > 0 && sorted[i].x - sorted[i - 1].x < OVERLAP_PX) {
        const prev = sorted[i - 1];
        const prevOff = yOffset.get(prev.key) ?? 0;
        off = prevOff === 0 ? -4 : 0;
        if (prevOff === 0) yOffset.set(prev.key, 4);
      }
      yOffset.set(sorted[i].key, off);
    }

    return {
      label: m.label,
      dots: dots.map((d) => ({ ...d, yOff: yOffset.get(d.key) ?? 0 })),
    };
  });

  const legend =
    legendTeams ??
    (slices?.length
      ? slices.map((s) => ({ name: s.name, color: s.color }))
      : []);

  return (
    <div className={`chart-box ${className ?? ""}`.trim()}>
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <svg
        className="parallel-chart"
        viewBox={`0 0 ${VIEW_W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={title}
      >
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
                <g key={d.key}>
                  <title>{`${d.name}: ${d.label}`}</title>
                  <circle cx={d.x} cy={y + d.yOff} r={6} fill={d.color} stroke="#fff" strokeWidth={1} />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      {legend.length > 0 && (
        <ul className="parallel-chart__legend">
          {legend.map((s) => (
            <li key={s.name}>
              <span className="parallel-chart__swatch" style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}