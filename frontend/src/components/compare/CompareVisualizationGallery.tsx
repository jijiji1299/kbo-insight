import { useMemo } from "react";
import { ButterflyChart } from "@/components/charts/compare/ButterflyChart";
import { CompareBubbleChart } from "@/components/charts/compare/CompareBubbleChart";
import { CompareClevelandDotChart } from "@/components/charts/compare/CompareClevelandDotChart";
import { CompareDumbbellChart } from "@/components/charts/compare/CompareDumbbellChart";
import { CompareGroupedBarChart } from "@/components/charts/compare/CompareGroupedBarChart";
import { CompareHeatmap } from "@/components/charts/compare/CompareHeatmap";
import { CompareMetricScatter } from "@/components/charts/compare/CompareMetricScatter";
import { CompareProfileLineChart } from "@/components/charts/compare/CompareProfileLineChart";
import { CompareRadarChart } from "@/components/charts/compare/CompareRadarChart";
import { CompareRadialBarChart } from "@/components/charts/compare/CompareRadialBarChart";
import { CompareSideBySideBars } from "@/components/charts/compare/CompareSideBySideBars";
import { CompareSmallMultiplesBars } from "@/components/charts/compare/CompareSmallMultiplesBars";
import { ParallelCoordinatesChart } from "@/components/charts/compare/ParallelCoordinatesChart";
import { COMPARE_PLAYER_COLORS } from "@/components/charts/chartTheme";
import type { CompareMetricDef } from "@/components/compare/compareMetrics";
import {
  butterflyRows,
  dumbbellRows,
  normalizeAmongPlayers,
} from "@/components/compare/normalizeCompare";
const NORM_HINT =
  "비교 선수 집단 내 min-max 정규화(0~100). 낮을수록 좋은 지표(ERA 등)는 값이 낮을수록 100에 가깝습니다.";

export type CompareGalleryMode = "batting" | "pitching";

interface CompareVisualizationGalleryProps<T extends { player_name: string }> {
  players: T[];
  metrics: CompareMetricDef<T>[];
  playerPath: (name: string) => string;
  mode: CompareGalleryMode;
}

export function CompareVisualizationGallery<T extends { player_name: string }>({
  players,
  metrics,
  playerPath,
  mode,
}: CompareVisualizationGalleryProps<T>) {
  const norm = useMemo(
    () => normalizeAmongPlayers(players, metrics, COMPARE_PLAYER_COLORS),
    [players, metrics],
  );

  const isTwo = players.length === 2;
  const metricLabels = norm.metrics.map((m) => m.label);
  const playerNames = players.map((p) => p.player_name);

  const butterflyData =
    isTwo && players.length === 2 ? butterflyRows(players as [T, T], metrics) : [];

  const dumbbellData =
    isTwo && players.length === 2 ? dumbbellRows(players as [T, T], metrics) : [];

  const scatterKeys =
    mode === "batting"
      ? { x: "gpa", y: "isop", xLabel: "GPA", yLabel: "ISOP" }
      : { x: "k9", y: "whip", xLabel: "K/9", yLabel: "WHIP" };

  const bubbleKeys =
    mode === "batting"
      ? { x: "avg", y: "hr", z: "rbi", xLabel: "AVG", yLabel: "HR", zLabel: "RBI" }
      : { x: "ip", y: "so", z: "era", xLabel: "IP", yLabel: "SO", zLabel: "ERA" };

  const scatterPoints = useMemo(() => {
    const mx = metrics.find((m) => m.key === scatterKeys.x);
    const my = metrics.find((m) => m.key === scatterKeys.y);
    if (!mx || !my) return [];
    return players
      .map((p, i) => {
        const x = mx.getValue(p);
        const y = my.getValue(p);
        return {
          name: p.player_name,
          x: x ?? NaN,
          y: y ?? NaN,
          playerPath: playerPath(p.player_name),
          color: COMPARE_PLAYER_COLORS[i % COMPARE_PLAYER_COLORS.length],
        };
      })
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }, [players, metrics, playerPath, scatterKeys.x, scatterKeys.y]);

  const bubblePoints = useMemo(() => {
    const mx = metrics.find((m) => m.key === bubbleKeys.x);
    const my = metrics.find((m) => m.key === bubbleKeys.y);
    const mz = metrics.find((m) => m.key === bubbleKeys.z);
    if (!mx || !my || !mz) return [];
    return players
      .map((p, i) => {
        const x = mx.getValue(p);
        const y = my.getValue(p);
        const z = mz.getValue(p);
        return {
          name: p.player_name,
          x: x ?? NaN,
          y: y ?? NaN,
          z: z ?? NaN,
          playerPath: playerPath(p.player_name),
          color: COMPARE_PLAYER_COLORS[i % COMPARE_PLAYER_COLORS.length],
        };
      })
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z));
  }, [players, metrics, playerPath, bubbleKeys.x, bubbleKeys.y, bubbleKeys.z]);

  if (players.length < 2) return null;

  return (
    <section className="compare-charts-section">
      <h3 className="compare-charts-section__title">비교 차트</h3>
      <p className="chart-box__hint compare-charts-section__lead">
        평가용으로 차트 유형을 모두 표시합니다. 마음에 들지 않는 항목은 이후 코드에서 제거할 수 있습니다.
      </p>

      <div className="chart-grid chart-grid--dense">
        <CompareRadarChart
          title="레이더(스타) 차트"
          hint={NORM_HINT}
          data={norm.radarRows}
          players={norm.players}
        />
        <ParallelCoordinatesChart
          title="평행좌표 그래프"
          hint={NORM_HINT}
          metricLabels={metricLabels}
          series={norm.parallelSeries}
        />
        <CompareHeatmap
          title="히트맵"
          hint={`${NORM_HINT} 셀 숫자는 원시 기록입니다.`}
          playerNames={playerNames}
          metricLabels={metricLabels}
          cells={norm.cells}
        />
        <CompareProfileLineChart
          title="지표 프로필 라인"
          hint={NORM_HINT}
          data={norm.metricRows}
          players={norm.players}
        />
        <CompareGroupedBarChart
          title="그룹 막대 (정규화)"
          hint={NORM_HINT}
          data={norm.metricRows}
          players={norm.players}
        />
        <CompareClevelandDotChart
          title="클리블랜드 도트 플롯"
          hint="지표별 원시 스케일. 같은 줄에서 점 위치로 비교합니다."
          players={players}
          metrics={metrics}
          slices={norm.players}
        />
        <CompareMetricScatter
          title={`산점도: ${scatterKeys.xLabel} vs ${scatterKeys.yLabel}`}
          hint="원시 값. 점 위치로 2차원 비교."
          xLabel={scatterKeys.xLabel}
          yLabel={scatterKeys.yLabel}
          points={scatterPoints}
          players={norm.players}
        />
        <CompareRadialBarChart
          title="방사형 막대"
          hint={NORM_HINT}
          players={norm.players}
          cells={norm.cells}
        />
        <CompareBubbleChart
          title={`버블: ${bubbleKeys.xLabel}·${bubbleKeys.yLabel}·${bubbleKeys.zLabel}(크기)`}
          hint="원시 값. 버블 크기는 세 번째 지표."
          xLabel={bubbleKeys.xLabel}
          yLabel={bubbleKeys.yLabel}
          zLabel={bubbleKeys.zLabel}
          points={bubblePoints}
          players={norm.players}
        />
        <CompareSmallMultiplesBars
          title="스몰 멀티플 (지표별 막대)"
          hint="각 패널 내 막대 길이는 해당 지표 최댓값 대비 비율(원시)."
          players={players}
          metrics={metrics}
          slices={norm.players}
        />
      </div>

      {isTwo && (
        <>
          <h4 className="compare-charts-section__subtitle">2인 전용</h4>
          <div className="chart-grid">
            <ButterflyChart
              title="버터플라이 차트"
              hint="좌·우 막대는 각 선수의 원시 기록 크기(좌측은 음수 축으로 대칭)."
              nameA={players[0].player_name}
              nameB={players[1].player_name}
              data={butterflyData}
            />
            <CompareDumbbellChart
              title="덤벨 차트"
              hint="지표별로 두 선수를 같은 스케일(해당 지표 min-max)에 매핑한 0~100 위치."
              nameA={players[0].player_name}
              nameB={players[1].player_name}
              data={dumbbellData}
            />
            <CompareSideBySideBars
              title="나란한 가로 막대"
              hint="원시 기록 그대로 비교."
              players={players as [T, T]}
              names={[players[0].player_name, players[1].player_name]}
              metrics={metrics}
            />
          </div>
        </>
      )}
    </section>
  );
}