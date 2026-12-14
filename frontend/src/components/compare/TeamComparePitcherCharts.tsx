import { useMemo } from "react";
import type { PitchingStat } from "@/types/pitching";
import { CompareClevelandDotChart } from "@/components/charts/compare/CompareClevelandDotChart";
import { CompareMetricScatter } from "@/components/charts/compare/CompareMetricScatter";
import { CompareSmallMultiplesBars } from "@/components/charts/compare/CompareSmallMultiplesBars";
import { PITCHING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { compareTeamColors, teamBrandColor } from "@/constants/teamColors";
import { pitchingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

const PITCHER_METRICS = PITCHING_COMPARE_METRICS.filter((m) =>
  ["era", "whip", "so", "k9"].includes(m.key),
);

interface TeamComparePitcherChartsProps {
  focusPitching: PitchingStat[];
  opponentPitching: PitchingStat[];
  focusTeam: string;
  opponentTeam: string;
}

export function TeamComparePitcherCharts({
  focusPitching,
  opponentPitching,
  focusTeam,
  opponentTeam,
}: TeamComparePitcherChartsProps) {
  const combined = useMemo(
    () => [...focusPitching, ...opponentPitching],
    [focusPitching, opponentPitching],
  );

  const teamColors = useMemo(
    () => compareTeamColors(focusTeam, opponentTeam),
    [focusTeam, opponentTeam],
  );

  const colorForTeam = (teamName: string) =>
    teamName === focusTeam ? teamColors.focus : teamColors.opponent;

  const scatterPoints = useMemo(() => {
    const mx = PITCHER_METRICS.find((m) => m.key === "k9");
    const my = PITCHER_METRICS.find((m) => m.key === "whip");
    if (!mx || !my) return [];
    return combined
      .map((p) => ({
        name: playerLabel(p),
        x: mx.getValue(p) ?? NaN,
        y: my.getValue(p) ?? NaN,
        playerPath: pitchingPlayerPath(p),
        color: colorForTeam(p.team_name),
      }))
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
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
      <h4 className="page-title page-title--sub">투수단 심화 차트</h4>
      <p className="chart-box__hint compare-charts-section__lead">
        양 구단 투수단(최소 IP 조건)을 같은 차트에서 봅니다.
      </p>
      <div className="chart-grid chart-grid--dense">
        <CompareMetricScatter
          title="산점도: K/9 vs WHIP"
          hint={`가로 ${pitchingAbbrWithName("K/9")}, 세로 ${pitchingAbbrWithName("WHIP")} — 원시 기록이며 색은 구단입니다.`}
          xLabel="K/9"
          yLabel="WHIP"
          points={scatterPoints}
          players={legendTeams}
        />
        <CompareClevelandDotChart
          className="chart-grid__full-span"
          title="클리블랜드 도트 (투수)"
          hint="지표별 원시 기록입니다. 점 위치로 비교하며, 색은 구단입니다."
          players={combined}
          metrics={PITCHER_METRICS}
          legendTeams={legendTeams}
          getPlayerColor={(p) => teamBrandColor(p.team_name)}
          getPlayerLabel={playerLabel}
        />
        <CompareSmallMultiplesBars
          title="스몰 멀티플 (투수)"
          hint={`지표별 원시 기록입니다. ${pitchingAbbrWithName("ERA")}·${pitchingAbbrWithName("WHIP")}은 낮을수록 유리합니다.`}
          players={combined}
          metrics={PITCHER_METRICS}
          getPlayerColor={(p) => teamBrandColor(p.team_name)}
          getPlayerLabel={playerLabel}
        />
      </div>
    </section>
  );
}