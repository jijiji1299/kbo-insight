import type { TeamSideSummary } from "@/api/teamCompare";
import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import type { NormalizedCell } from "@/components/compare/normalizeCompare";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";

/** 두 구단 간 상대 비중(0~100). 합은 100. 동률·결측 시 50/50. */
export function pairShareScores(
  a: number | null,
  b: number | null,
  higherIsBetter: boolean,
): [number, number] {
  if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b)) {
    return [50, 50];
  }
  if (a <= 0 || b <= 0) {
    if (higherIsBetter) {
      const sum = a + b;
      if (sum <= 0) return [50, 50];
      const focus = (a / sum) * 100;
      return [Math.round(focus), Math.round(100 - focus)];
    }
    return [50, 50];
  }
  let wa: number;
  let wb: number;
  if (higherIsBetter) {
    wa = a;
    wb = b;
  } else {
    wa = 1 / a;
    wb = 1 / b;
  }
  const sum = wa + wb;
  if (sum <= 0) return [50, 50];
  const focus = (wa / sum) * 100;
  const fa = Math.round(Math.max(0, Math.min(100, focus)));
  return [fa, 100 - fa];
}

type MetricSpec = {
  metric: string;
  getValue: (s: TeamSideSummary) => number | null;
  higher: boolean;
  fmt: (v: number | null) => string;
};

const TEAM_COMPARE_SPECS: MetricSpec[] = [
  {
    metric: "팀 타율",
    getValue: (s) => toNum(s.batting.team_avg),
    higher: true,
    fmt: (v) => (v == null ? "-" : fmtAvg(v)),
  },
  {
    metric: "팀 SLG",
    getValue: (s) => toNum(s.batting.team_slg),
    higher: true,
    fmt: (v) => (v == null ? "-" : fmtAvg(v)),
  },
  {
    metric: "팀 HR",
    getValue: (s) => s.batting.team_hr,
    higher: true,
    fmt: (v) => (v == null ? "-" : String(v)),
  },
  {
    metric: "팀 타점",
    getValue: (s) => s.batting.team_rbi,
    higher: true,
    fmt: (v) => (v == null ? "-" : String(v)),
  },
  {
    metric: "팀 ERA",
    getValue: (s) => toNum(s.pitching.team_era),
    higher: false,
    fmt: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    metric: "팀 WHIP",
    getValue: (s) => toNum(s.pitching.team_whip),
    higher: false,
    fmt: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
];

export type TeamMetricShareRow = {
  metric: string;
  focusShare: number;
  opponentShare: number;
  focusLabel: string;
  opponentLabel: string;
};

export function buildTeamMetricShareRows(
  focus: TeamSideSummary,
  opponent: TeamSideSummary,
): TeamMetricShareRow[] {
  return TEAM_COMPARE_SPECS.map((spec) => {
    const rawA = spec.getValue(focus);
    const rawB = spec.getValue(opponent);
    const [focusShare, opponentShare] = pairShareScores(rawA, rawB, spec.higher);
    return {
      metric: spec.metric,
      focusShare,
      opponentShare,
      focusLabel: spec.fmt(rawA),
      opponentLabel: spec.fmt(rawB),
    };
  });
}

export function buildRadarRows(
  focus: TeamSideSummary,
  opponent: TeamSideSummary,
  nameA: string,
  nameB: string,
): Record<string, string | number>[] {
  const specs: MetricSpec[] = [
    ...TEAM_COMPARE_SPECS,
    {
      metric: "팀 XR",
      getValue: (s) => toNum(s.batting.team_xr),
      higher: true,
      fmt: (v) => (v == null ? "-" : fmtRate(v, 1)),
    },
  ];
  return specs.map((s) => {
    const rawA = s.getValue(focus);
    const rawB = s.getValue(opponent);
    const [left, right] = pairShareScores(rawA, rawB, s.higher);
    return { metric: s.metric, [nameA]: left, [nameB]: right };
  });
}

/** @deprecated 2구단 min-max 정규화는 0/100만 나옴. buildTeamMetricShareRows 사용. */
export function normPair(
  a: number | null,
  b: number | null,
  higherIsBetter: boolean,
): [number, number] {
  return pairShareScores(a, b, higherIsBetter);
}

export function buildDumbbellData(
  focus: TeamSideSummary,
  opponent: TeamSideSummary,
): { metric: string; a: number; b: number; aLabel: string; bLabel: string }[] {
  return buildTeamMetricShareRows(focus, opponent).map((row) => ({
    metric: row.metric,
    a: row.focusShare,
    b: row.opponentShare,
    aLabel: row.focusLabel,
    bLabel: row.opponentLabel,
  }));
}

export function buildTwoTeamHeatmapCells(
  focus: TeamSideSummary,
  opponent: TeamSideSummary,
  metrics: CompareMetricDef<TeamSideSummary>[],
): NormalizedCell[] {
  const cells: NormalizedCell[] = [];
  const sides = [
    { name: focus.team_name, summary: focus },
    { name: opponent.team_name, summary: opponent },
  ] as const;

  for (const m of metrics) {
    const rawFocus = m.getValue(focus);
    const rawOpp = m.getValue(opponent);
    const [focusShare] = pairShareScores(rawFocus, rawOpp, m.higherIsBetter);
    const oppShare = 100 - focusShare;

    for (const [i, side] of sides.entries()) {
      const raw = m.getValue(side.summary);
      const share = i === 0 ? focusShare : oppShare;
      cells.push({
        playerName: side.name,
        metricKey: m.key,
        metricLabel: m.label,
        raw,
        norm: share,
        formatted: m.format(raw),
      });
    }
  }
  return cells;
}