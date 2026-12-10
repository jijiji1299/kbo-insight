import type { BattingStat } from "@/types/batting";
import type { PitchingStat } from "@/types/pitching";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";

export interface CompareMetricDef<T> {
  key: string;
  label: string;
  getValue: (player: T) => number | null;
  higherIsBetter: boolean;
  format: (value: number | null) => string;
}

export const BATTING_COMPARE_METRICS: CompareMetricDef<BattingStat>[] = [
  {
    key: "avg",
    label: "AVG",
    getValue: (p) => toNum(p.avg),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtAvg(v)),
  },
  {
    key: "hr",
    label: "HR",
    getValue: (p) => p.hr,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
  {
    key: "rbi",
    label: "RBI",
    getValue: (p) => p.rbi,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
  {
    key: "gpa",
    label: "GPA",
    getValue: (p) => toNum(p.gpa),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v)),
  },
  {
    key: "isop",
    label: "ISOP",
    getValue: (p) => toNum(p.isop),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v)),
  },
  {
    key: "xr",
    label: "XR",
    getValue: (p) => toNum(p.xr),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 1)),
  },
  {
    key: "bb_k",
    label: "BB/K",
    getValue: (p) => toNum(p.bb_k),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "hits",
    label: "H",
    getValue: (p) => p.hits,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
];

export const PITCHING_COMPARE_METRICS: CompareMetricDef<PitchingStat>[] = [
  {
    key: "era",
    label: "ERA",
    getValue: (p) => toNum(p.era),
    higherIsBetter: false,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "whip",
    label: "WHIP",
    getValue: (p) => toNum(p.whip),
    higherIsBetter: false,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "so",
    label: "SO",
    getValue: (p) => p.so,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
  {
    key: "ip",
    label: "IP",
    getValue: (p) => toNum(p.ip),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 1)),
  },
  {
    key: "saves",
    label: "SV",
    getValue: (p) => p.saves,
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : String(v)),
  },
  {
    key: "k9",
    label: "K/9",
    getValue: (p) => toNum(p.k9),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "k_bb",
    label: "K-BB",
    getValue: (p) => toNum(p.k_bb),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 2)),
  },
  {
    key: "wpct",
    label: "WPCT",
    getValue: (p) => toNum(p.wpct),
    higherIsBetter: true,
    format: (v) => (v == null ? "-" : fmtRate(v, 3)),
  },
];