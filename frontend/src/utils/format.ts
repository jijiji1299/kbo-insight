import type { Numeric } from "@/types/batting";

export function toNum(value: Numeric | undefined): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function fmtAvg(value: Numeric | undefined): string {
  const n = toNum(value);
  if (n == null) return "-";
  return n.toFixed(3);
}

export function fmtRate(value: Numeric | undefined, digits = 3): string {
  const n = toNum(value);
  if (n == null) return "-";
  return n.toFixed(digits);
}