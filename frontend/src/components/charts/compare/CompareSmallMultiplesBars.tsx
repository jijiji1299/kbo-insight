import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareSmallMultiplesBarsProps<T extends { player_name: string }> {
  title: string;
  hint?: string;
  players: T[];
  metrics: CompareMetricDef<T>[];
  slices: PlayerSlice[];
  /** Show first N metrics to keep grid compact */
  maxMetrics?: number;
}

export function CompareSmallMultiplesBars<T extends { player_name: string }>({
  title,
  hint,
  players,
  metrics,
  slices,
  maxMetrics = 6,
}: CompareSmallMultiplesBarsProps<T>) {
  const subset = metrics.slice(0, maxMetrics);

  return (
    <div className="chart-box compare-small-multiples">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <div className="compare-small-multiples__grid">
        {subset.map((m) => {
          const values = players.map((p) => ({
            name: p.player_name,
            raw: m.getValue(p),
          }));
          const finite = values
            .map((v) => v.raw)
            .filter((v): v is number => v != null && Number.isFinite(v));
          const max = finite.length ? Math.max(...finite) : 1;
          return (
            <div key={m.key} className="compare-small-multiples__panel">
              <h4 className="compare-small-multiples__label">{m.label}</h4>
              {values.map((v, i) => {
                const widthPct =
                  v.raw != null && Number.isFinite(v.raw) && max > 0
                    ? (v.raw / max) * 100
                    : 0;
                const color = slices[i]?.color ?? "#0747a6";
                return (
                  <div key={v.name} className="compare-small-multiples__row">
                    <span className="compare-small-multiples__name">{v.name}</span>
                    <div className="compare-small-multiples__bar-wrap" aria-hidden>
                      <div
                        className="compare-small-multiples__bar"
                        style={{ width: `${widthPct}%`, background: color }}
                        title={m.format(v.raw)}
                      />
                    </div>
                    <span className="compare-small-multiples__val">{m.format(v.raw)}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}