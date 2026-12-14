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
import { playerLabel, type PlayerLabelRow } from "@/utils/playerDisplay";

const NORM_HINT =
  "비교에 포함된 선수들 기준 지표별 min–max 정규화(0–100). ERA·WHIP 등은 낮을수록 100에 가깝게 표시합니다. 툴팁·셀 숫자는 원시 기록입니다.";

export type CompareGalleryMode = "batting" | "pitching";

interface CompareVisualizationGalleryProps<T extends PlayerLabelRow> {
  players: T[];
  metrics: CompareMetricDef<T>[];
  playerPath: (row: T) => string;
  mode: CompareGalleryMode;
}

export function CompareVisualizationGallery<T extends PlayerLabelRow>({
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
  const playerNames = players.map((p) => playerLabel(p));

  const butterflyData =
    isTwo && players.length === 2 ? butterflyRows(players as [T, T], metrics) : [];

  const dumbbellData =
    isTwo && players.length === 2 ? dumbbellRows(players as [T, T], metrics) : [];

  const scatterKeys = { x: "k9", y: "whip", xLabel: "K/9", yLabel: "WHIP" } as const;

  const bubbleKeys =
    mode === "batting"
      ? { x: "avg", y: "hr", z: "rbi", xLabel: "AVG", yLabel: "HR", zLabel: "RBI" }
      : { x: "ip", y: "so", z: "era", xLabel: "IP", yLabel: "SO", zLabel: "ERA" };

  const scatterPoints = useMemo(() => {
    if (mode !== "pitching") return [];
    const mx = metrics.find((m) => m.key === scatterKeys.x);
    const my = metrics.find((m) => m.key === scatterKeys.y);
    if (!mx || !my) return [];
    return players
      .map((p, i) => {
        const x = mx.getValue(p);
        const y = my.getValue(p);
        return {
          name: playerLabel(p),
          x: x ?? NaN,
          y: y ?? NaN,
          playerPath: playerPath(p),
          color: COMPARE_PLAYER_COLORS[i % COMPARE_PLAYER_COLORS.length],
        };
      })
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }, [players, metrics, playerPath, mode, scatterKeys.x, scatterKeys.y]);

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
          name: playerLabel(p),
          x: x ?? NaN,
          y: y ?? NaN,
          z: z ?? NaN,
          playerPath: playerPath(p),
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
        선수별 기록을 여러 형태로 비교합니다. 각 차트 설명을 참고하고, 값은 툴팁·표에서 확인하세요.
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
          hint="지표별 원시 기록입니다. 같은 줄에서 점 위치로 비교합니다."
          players={players}
          metrics={metrics}
          slices={norm.players}
        />
        {mode === "pitching" && (
          <CompareMetricScatter
            title={`산점도: ${scatterKeys.xLabel} vs ${scatterKeys.yLabel}`}
            hint="원시 기록 산점도입니다. 점 위치로 두 지표를 함께 봅니다."
            xLabel={scatterKeys.xLabel}
            yLabel={scatterKeys.yLabel}
            points={scatterPoints}
            players={norm.players}
          />
        )}
        <CompareBubbleChart
          title={`버블: ${bubbleKeys.xLabel}·${bubbleKeys.yLabel}·${bubbleKeys.zLabel}(크기)`}
          hint="원시 기록입니다. 버블 크기는 세 번째 지표입니다."
          xLabel={bubbleKeys.xLabel}
          yLabel={bubbleKeys.yLabel}
          zLabel={bubbleKeys.zLabel}
          points={bubblePoints}
          players={norm.players}
        />
        <CompareSmallMultiplesBars
          title="스몰 멀티플 (지표별 막대)"
          hint="지표별 막대 길이는 해당 지표 최댓값 대비 비율(원시 기록)입니다."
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
              hint="좌·우 막대는 각 선수의 원시 기록입니다(좌측은 대칭 축)."
              nameA={playerLabel(players[0])}
              nameB={playerLabel(players[1])}
              data={butterflyData}
            />
            <CompareDumbbellChart
              title="덤벨 차트"
              hint="지표별 min–max를 0–100으로 맞춘 뒤 두 선수의 위치를 비교합니다."
              nameA={playerLabel(players[0])}
              nameB={playerLabel(players[1])}
              data={dumbbellData}
            />
            <CompareSideBySideBars
              title="나란한 가로 막대"
              hint="지표별 원시 기록을 나란히 비교합니다."
              players={players as [T, T]}
              names={[playerLabel(players[0]), playerLabel(players[1])]}
              metrics={metrics}
            />
          </div>
        </>
      )}
    </section>
  );
}