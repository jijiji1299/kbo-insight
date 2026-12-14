import { useMemo } from "react";
import type { TeamSideSummary } from "@/api/teamCompare";
import { CompareHeatmap } from "@/components/charts/compare/CompareHeatmap";
import {
  TEAM_BATTING_METRICS,
  TEAM_PITCHING_METRICS,
} from "@/components/compare/teamCompareMetrics";
import { buildTwoTeamHeatmapCells } from "@/components/compare/teamCompareViz";

const TEAM_HEATMAP_HINT =
  "셀 배경색은 두 구단 합 대비 해당 지표 비중(%)입니다. 셀 숫자는 원시 팀 기록입니다.";

interface TeamCompareTeamChartsProps {
  focus: TeamSideSummary;
  opponent: TeamSideSummary;
}

export function TeamCompareTeamCharts({ focus, opponent }: TeamCompareTeamChartsProps) {
  const metrics = useMemo(
    () => [...TEAM_BATTING_METRICS, ...TEAM_PITCHING_METRICS],
    [],
  );

  const cells = useMemo(
    () => buildTwoTeamHeatmapCells(focus, opponent, metrics),
    [focus, opponent, metrics],
  );

  const metricLabels = metrics.map((m) => m.label);
  const playerNames = [focus.team_name, opponent.team_name];

  return (
    <div className="chart-grid chart-grid--dense">
      <CompareHeatmap
        title="팀 지표 히트맵"
        hint={TEAM_HEATMAP_HINT}
        playerNames={playerNames}
        metricLabels={metricLabels}
        cells={cells}
        rowHeaderLabel="구단"
      />
    </div>
  );
}