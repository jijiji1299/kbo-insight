import type { CompareMetricDef } from "./compareMetrics";
import { playerLabel, type PlayerLabelRow } from "@/utils/playerDisplay";

export interface PlayerSlice {
  name: string;
  color: string;
}

export interface NormalizedCell {
  playerName: string;
  metricKey: string;
  metricLabel: string;
  raw: number | null;
  norm: number | null;
  formatted: string;
}

export interface NormalizedCompareData {
  players: PlayerSlice[];
  metrics: { key: string; label: string }[];
  cells: NormalizedCell[];
  /** One radar row per metric (Recharts RadarChart data shape) */
  radarRows: Record<string, string | number>[];
  /** Profile / grouped bar: one row per metric */
  metricRows: Array<Record<string, string | number>>;
  /** Parallel coords: series per player, points per metric 0..100 */
  parallelSeries: Array<{ name: string; color: string; values: (number | null)[] }>;
}

function normScore(
  value: number,
  min: number,
  max: number,
  higherIsBetter: boolean,
): number {
  if (max === min) return 50;
  const t = (value - min) / (max - min);
  const score = higherIsBetter ? t : 1 - t;
  return Math.round(Math.max(0, Math.min(100, score * 100)));
}

export function normalizeAmongPlayers<T extends PlayerLabelRow>(
  players: T[],
  metrics: CompareMetricDef<T>[],
  colors: readonly string[],
): NormalizedCompareData {
  const playerSlices: PlayerSlice[] = players.map((p, i) => ({
    name: playerLabel(p),
    color: colors[i % colors.length] ?? colors[0],
  }));

  const cells: NormalizedCell[] = [];
  const metricRows: Array<Record<string, string | number>> = [];

  for (const m of metrics) {
    const rawValues = players.map((p) => m.getValue(p));
    const finite = rawValues.filter((v): v is number => v != null && Number.isFinite(v));
    const min = finite.length ? Math.min(...finite) : 0;
    const max = finite.length ? Math.max(...finite) : 0;

    const row: Record<string, string | number> = { metric: m.label, metricKey: m.key };

    players.forEach((p) => {
      const label = playerLabel(p);
      const raw = m.getValue(p);
      const norm =
        raw != null && Number.isFinite(raw) ? normScore(raw, min, max, m.higherIsBetter) : null;
      cells.push({
        playerName: label,
        metricKey: m.key,
        metricLabel: m.label,
        raw,
        norm,
        formatted: m.format(raw),
      });
      row[label] = norm ?? 0;
      row[`${label}__raw`] = raw ?? "";
    });

    metricRows.push(row);
  }

  const radarRows = metrics.map((m) => {
    const row: Record<string, string | number> = { metric: m.label };
    players.forEach((p) => {
      const label = playerLabel(p);
      const cell = cells.find(
        (c) => c.playerName === label && c.metricKey === m.key,
      );
      row[label] = cell?.norm ?? 0;
    });
    return row;
  });

  const parallelSeries = players.map((p, pi) => ({
    name: playerLabel(p),
    color: playerSlices[pi].color,
    values: metrics.map((m) => {
      const label = playerLabel(p);
      const cell = cells.find(
        (c) => c.playerName === label && c.metricKey === m.key,
      );
      return cell?.norm ?? null;
    }),
  }));

  return {
    players: playerSlices,
    metrics: metrics.map((m) => ({ key: m.key, label: m.label })),
    cells,
    radarRows,
    metricRows,
    parallelSeries,
  };
}

/** Scale values to positive range for butterfly (magnitude bars). */
export function butterflyRows<T>(
  players: [T, T],
  metrics: CompareMetricDef<T>[],
): { metric: string; left: number; right: number; leftLabel: string; rightLabel: string }[] {
  return metrics.map((m) => {
    const a = m.getValue(players[0]);
    const b = m.getValue(players[1]);
    const av = a != null && Number.isFinite(a) ? a : 0;
    const bv = b != null && Number.isFinite(b) ? b : 0;
    return {
      metric: m.label,
      left: -Math.abs(av),
      right: Math.abs(bv),
      leftLabel: m.format(a),
      rightLabel: m.format(b),
    };
  });
}

export function dumbbellRows<T>(
  players: [T, T],
  metrics: CompareMetricDef<T>[],
): {
  metric: string;
  a: number;
  b: number;
  aLabel: string;
  bLabel: string;
}[] {
  return metrics.map((m) => {
    const va = m.getValue(players[0]);
    const vb = m.getValue(players[1]);
    let a = va != null && Number.isFinite(va) ? va : 0;
    let b = vb != null && Number.isFinite(vb) ? vb : 0;
    const finite = [va, vb].filter((v): v is number => v != null && Number.isFinite(v));
    if (finite.length >= 2) {
      const min = Math.min(...finite);
      const max = Math.max(...finite);
      if (max > min) {
        a = ((a - min) / (max - min)) * 100;
        b = ((b - min) / (max - min)) * 100;
      } else {
        a = 50;
        b = 50;
      }
    }
    return {
      metric: m.label,
      a,
      b,
      aLabel: m.format(va),
      bLabel: m.format(vb),
    };
  });
}