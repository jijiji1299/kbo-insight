import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

interface CompareSmallMultiplesBarsProps<T extends { player_name: string; team_name?: string }> {
  title: string;
  hint?: string;
  className?: string;
  players: T[];
  metrics: CompareMetricDef<T>[];
  /** @deprecated prefer getPlayerColor */
  slices?: PlayerSlice[];
  getPlayerLabel?: (player: T) => string;
  getPlayerColor?: (player: T) => string;
  maxMetrics?: number;
}

export function CompareSmallMultiplesBars<T extends { player_name: string; team_name?: string }>({
  title,
  hint,
  className,
  players,
  metrics,
  slices,
  getPlayerLabel,
  getPlayerColor,
  maxMetrics,
}: CompareSmallMultiplesBarsProps<T>) {
  const subset = maxMetrics != null ? metrics.slice(0, maxMetrics) : metrics;
  const labelOf = (p: T) => (getPlayerLabel ? getPlayerLabel(p) : p.player_name);
  const colorOf = (p: T, i: number) =>
    getPlayerColor ? getPlayerColor(p) : slices?.[i]?.color ?? "#0747a6";

  return (
    <div className={`chart-box compare-small-multiples chart-grid__full-span ${className ?? ""}`.trim()}>
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <div className="compare-small-multiples__scroll">
        <div className="compare-small-multiples__grid">
          {subset.map((m) => {
            const values = players
              .map((p, i) => ({
                key: `${labelOf(p)}-${i}`,
                name: labelOf(p),
                raw: m.getValue(p),
                color: colorOf(p, i),
              }))
              .sort((a, b) => {
                const miss = m.higherIsBetter ? -Infinity : Infinity;
                const av = a.raw ?? miss;
                const bv = b.raw ?? miss;
                return m.higherIsBetter ? bv - av : av - bv;
              });
            const finite = values
              .map((v) => v.raw)
              .filter((v): v is number => v != null && Number.isFinite(v));
            const max = finite.length ? Math.max(...finite) : 1;
            return (
              <div key={m.key} className="compare-small-multiples__panel">
                <h4 className="compare-small-multiples__label">{m.label}</h4>
                {values.map((v) => {
                  const widthPct =
                    v.raw != null && Number.isFinite(v.raw) && max > 0
                      ? (v.raw / max) * 100
                      : 0;
                  return (
                    <div key={v.key} className="compare-small-multiples__row">
                      <span className="compare-small-multiples__name" title={v.name}>
                        {v.name}
                      </span>
                      <div className="compare-small-multiples__bar-wrap" aria-hidden>
                        <div
                          className="compare-small-multiples__bar"
                          style={{ width: `${widthPct}%`, background: v.color }}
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
    </div>
  );
}