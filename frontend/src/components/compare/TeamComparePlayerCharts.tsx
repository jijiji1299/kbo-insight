import { useMemo } from "react";
import type { BattingStat } from "@/types/batting";
import { CompareBubbleChart } from "@/components/charts/compare/CompareBubbleChart";
import { CompareClevelandDotChart } from "@/components/charts/compare/CompareClevelandDotChart";
import { CompareHeatmap } from "@/components/charts/compare/CompareHeatmap";
import { CompareSmallMultiplesBars } from "@/components/charts/compare/CompareSmallMultiplesBars";
import { ParallelCoordinatesChart } from "@/components/charts/compare/ParallelCoordinatesChart";
import { BATTING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { normalizeAmongPlayers } from "@/components/compare/normalizeCompare";
import { compareTeamColors, teamBrandColor } from "@/constants/teamColors";
import { battingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { battingAbbrWithName } from "@/utils/battingGlossary";

const PLAYER_METRICS = BATTING_COMPARE_METRICS.filter((m) =>
  ["gpa", "isop", "avg", "hr", "xr", "rbi"].includes(m.key),
);

const NORM_HINT =
  "이번 목록에 있는 타자들 기준 지표별 min–max 정규화(0–100)입니다. 셀·툴팁 숫자는 원시 기록입니다.";

interface TeamComparePlayerChartsProps {
  focusBatting: BattingStat[];
  opponentBatting: BattingStat[];
  focusTeam: string;
  opponentTeam: string;
}

export function TeamComparePlayerCharts({
  focusBatting,
  opponentBatting,
  focusTeam,
  opponentTeam,
}: TeamComparePlayerChartsProps) {
  const combined = useMemo(
    () => [...focusBatting, ...opponentBatting],
    [focusBatting, opponentBatting],
  );

  const teamColors = useMemo(
    () => compareTeamColors(focusTeam, opponentTeam),
    [focusTeam, opponentTeam],
  );

  const colorForTeam = (teamName: string) =>
    teamName === focusTeam ? teamColors.focus : teamColors.opponent;

  const norm = useMemo(() => {
    const base = normalizeAmongPlayers(combined, PLAYER_METRICS, [
      teamColors.focus,
      teamColors.opponent,
    ]);
    const teamColor = (teamName: string) =>
      teamName === focusTeam ? teamColors.focus : teamColors.opponent;
    const slices = combined.map((stat) => ({
      name: playerLabel(stat),
      color: teamColor(stat.team_name),
    }));
    const parallelSeries = base.parallelSeries.map((s, i) => ({
      ...s,
      color: teamColor(combined[i]?.team_name ?? ""),
    }));
    return { ...base, players: slices, parallelSeries };
  }, [combined, focusTeam, teamColors.focus, teamColors.opponent]);

  const bubblePoints = useMemo(() => {
    const mx = PLAYER_METRICS.find((m) => m.key === "avg");
    const my = PLAYER_METRICS.find((m) => m.key === "hr");
    const mz = PLAYER_METRICS.find((m) => m.key === "rbi");
    if (!mx || !my || !mz) return [];
    return combined
      .map((p) => ({
        name: playerLabel(p),
        x: mx.getValue(p) ?? NaN,
        y: my.getValue(p) ?? NaN,
        z: mz.getValue(p) ?? NaN,
        playerPath: battingPlayerPath(p),
        color: colorForTeam(p.team_name),
      }))
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z));
  }, [combined, focusTeam, teamColors.focus, teamColors.opponent]);

  const legendTeams = useMemo(
    () => [
      { name: focusTeam, color: teamColors.focus },
      { name: opponentTeam, color: teamColors.opponent },
    ],
    [focusTeam, opponentTeam, teamColors.focus, teamColors.opponent],
  );

  if (combined.length < 2) return null;

  return (
    <section className="compare-charts-section">
      <h4 className="page-title page-title--sub">타자단 심화 차트</h4>
      <p className="chart-box__hint compare-charts-section__lead">
        양 구단 타자단(최소 AB 조건)을 같은 차트에서 봅니다.
      </p>
      <div className="chart-grid chart-grid--dense">
        <CompareBubbleChart
          title="버블: AVG · HR · 타점(크기)"
          hint={`가로 ${battingAbbrWithName("AVG")}, 세로 ${battingAbbrWithName("HR")}, 크기 ${battingAbbrWithName("RBI")} — 원시 기록입니다.`}
          xLabel="AVG"
          yLabel="HR"
          zLabel="RBI"
          points={bubblePoints}
          players={legendTeams}
        />
        <CompareClevelandDotChart
          className="chart-grid__full-span"
          title="클리블랜드 도트 (지표별)"
          hint="지표별 원시 기록입니다. 같은 줄에서 점 위치로 비교하며, 색은 구단입니다."
          players={combined}
          metrics={PLAYER_METRICS}
          legendTeams={legendTeams}
          getPlayerColor={(p) => teamBrandColor(p.team_name)}
          getPlayerLabel={playerLabel}
        />
        <CompareSmallMultiplesBars
          title="스몰 멀티플 (지표별)"
          hint="지표별 원시 기록을 높은 순으로 표시합니다. 행이 많으면 스크롤합니다."
          players={combined}
          metrics={PLAYER_METRICS}
          getPlayerColor={(p) => teamBrandColor(p.team_name)}
          getPlayerLabel={playerLabel}
        />
        <CompareHeatmap
          title="타자 히트맵 (정규화)"
          hint={NORM_HINT}
          playerNames={combined.map((p) => playerLabel(p))}
          metricLabels={norm.metrics.map((m) => m.label)}
          cells={norm.cells}
        />
        <ParallelCoordinatesChart
          title="타자 평행좌표"
          hint={NORM_HINT}
          metricLabels={norm.metrics.map((m) => m.label)}
          series={norm.parallelSeries}
        />
      </div>
    </section>
  );
}