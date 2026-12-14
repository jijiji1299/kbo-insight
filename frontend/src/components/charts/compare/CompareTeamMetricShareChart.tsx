import type { TeamMetricShareRow } from "@/components/compare/teamCompareViz";

interface CompareTeamMetricShareChartProps {
  title: string;
  hint?: string;
  focusName: string;
  opponentName: string;
  focusColor: string;
  opponentColor: string;
  data: TeamMetricShareRow[];
}

const W = 720;
const ROW_H = 40;
const PAD = { left: 80, right: 24, top: 16, bottom: 16 };

export function CompareTeamMetricShareChart({
  title,
  hint,
  focusName,
  opponentName,
  focusColor,
  opponentColor,
  data,
}: CompareTeamMetricShareChartProps) {
  const H = PAD.top + PAD.bottom + data.length * ROW_H;
  const innerW = W - PAD.left - PAD.right;
  const midX = PAD.left + innerW / 2;

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <svg className="parallel-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <line
          x1={midX}
          y1={PAD.top - 4}
          x2={midX}
          y2={H - PAD.bottom + 4}
          stroke="#b0bcc8"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        {data.map((row, i) => {
          const y = PAD.top + i * ROW_H;
          const barY = y + 10;
          const barH = ROW_H - 18;
          const focusW = (row.focusShare / 100) * innerW;
          const oppW = innerW - focusW;
          return (
            <g key={row.metric}>
              <text x={PAD.left - 8} y={y + ROW_H / 2 + 4} textAnchor="end" fontSize={11}>
                {row.metric}
              </text>
              <rect
                x={PAD.left}
                y={barY}
                width={focusW}
                height={barH}
                fill={focusColor}
                rx={3}
              >
                <title>{`${focusName}: ${row.focusLabel} (${row.focusShare}%)`}</title>
              </rect>
              <rect
                x={PAD.left + focusW}
                y={barY}
                width={oppW}
                height={barH}
                fill={opponentColor}
                rx={3}
              >
                <title>{`${opponentName}: ${row.opponentLabel} (${row.opponentShare}%)`}</title>
              </rect>
              <text
                x={PAD.left + focusW / 2}
                y={barY + barH / 2 + 4}
                textAnchor="middle"
                fontSize={10}
                fill="#fff"
                pointerEvents="none"
              >
                {row.focusShare >= 18 ? row.focusLabel : ""}
              </text>
              <text
                x={PAD.left + focusW + oppW / 2}
                y={barY + barH / 2 + 4}
                textAnchor="middle"
                fontSize={10}
                fill="#fff"
                pointerEvents="none"
              >
                {row.opponentShare >= 18 ? row.opponentLabel : ""}
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="parallel-chart__legend">
        <li>
          <span className="parallel-chart__swatch" style={{ background: focusColor }} />
          {focusName}
        </li>
        <li>
          <span className="parallel-chart__swatch" style={{ background: opponentColor }} />
          {opponentName}
        </li>
      </ul>
    </div>
  );
}