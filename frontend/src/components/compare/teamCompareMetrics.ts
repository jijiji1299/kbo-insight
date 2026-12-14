import type { TeamSideSummary } from "@/api/teamCompare";
import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";

export const TEAM_BATTING_METRICS: CompareMetricDef<TeamSideSummary>[] = [
  {
    key: "team_avg",
    label: "팀 타율",
    getValue: (s) => toNum(s.batting.team_avg),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtAvg(v)),
  },
  {
    key: "team_slg",
    label: "팀 SLG",
    getValue: (s) => toNum(s.batting.team_slg),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtAvg(v)),
  },
  {
    key: "team_hr",
    label: "팀 HR",
    getValue: (s) => s.batting.team_hr,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
  {
    key: "team_rbi",
    label: "팀 타점",
    getValue: (s) => s.batting.team_rbi,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
];

export const TEAM_PITCHING_METRICS: CompareMetricDef<TeamSideSummary>[] = [
  {
    key: "team_era",
    label: "팀 ERA",
    getValue: (s) => toNum(s.pitching.team_era),
    higherIsBetter: false,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "team_whip",
    label: "팀 WHIP",
    getValue: (s) => toNum(s.pitching.team_whip),
    higherIsBetter: false,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
];