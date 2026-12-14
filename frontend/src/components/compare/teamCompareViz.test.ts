import { describe, expect, it } from "vitest";
import { pairShareScores } from "@/components/compare/teamCompareViz";

describe("pairShareScores", () => {
  it("returns 50/50 for equal values", () => {
    expect(pairShareScores(10, 10, true)).toEqual([50, 50]);
  });

  it("gives higher share to better batting value", () => {
    const [focus] = pairShareScores(0.3, 0.27, true);
    expect(focus).toBeGreaterThan(50);
  });

  it("gives higher share to lower ERA", () => {
    const [focus] = pairShareScores(3.5, 4.2, false);
    expect(focus).toBeGreaterThan(50);
  });

  it("sums to 100", () => {
    const [a, b] = pairShareScores(100, 40, true);
    expect(a + b).toBe(100);
  });
});