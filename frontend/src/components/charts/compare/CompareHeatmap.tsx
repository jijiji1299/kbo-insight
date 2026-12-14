import type { NormalizedCell } from "@/components/compare/normalizeCompare";

interface CompareHeatmapProps {
  title: string;
  hint?: string;
  playerNames: string[];
  metricLabels: string[];
  cells: NormalizedCell[];
  rowHeaderLabel?: string;
}

function cellLookup(
  cells: NormalizedCell[],
  player: string,
  metricLabel: string,
): NormalizedCell | undefined {
  return cells.find((c) => c.playerName === player && c.metricLabel === metricLabel);
}

function heatColor(norm: number | null): string {
  if (norm == null) return "#f0f4f8";
  const t = norm / 100;
  const r = Math.round(240 - t * 120);
  const g = Math.round(248 - t * 80);
  const b = Math.round(255 - t * 40);
  return `rgb(${r},${g},${b})`;
}

export function CompareHeatmap({
  title,
  hint,
  playerNames,
  metricLabels,
  cells,
  rowHeaderLabel = "선수",
}: CompareHeatmapProps) {
  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <div className="table-wrap">
        <table className="compare-heatmap">
          <thead>
            <tr>
              <th>{rowHeaderLabel}</th>
              {metricLabels.map((m) => (
                <th key={m}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {playerNames.map((name) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {metricLabels.map((ml) => {
                  const c = cellLookup(cells, name, ml);
                  return (
                    <td
                      key={ml}
                      style={{ background: heatColor(c?.norm ?? null) }}
                      title={
                        c
                          ? `${ml}: ${c.formatted} (정규화 ${c.norm ?? "-"})`
                          : undefined
                      }
                    >
                      {c?.formatted ?? "-"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}