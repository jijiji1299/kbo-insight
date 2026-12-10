import { useMemo, useState } from "react";
import { fetchLeaderboard } from "@/api/batting";
import { fetchSummary } from "@/api/batting";
import { fetchPitchingLeaderboard, fetchPitchingStats, fetchPitchingSummary } from "@/api/pitching";
import { fetchSeasons } from "@/api/batting";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { ScatterChart } from "@/components/charts/ScatterChart";
import { SeasonSelect } from "@/components/SeasonSelect";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { toNum } from "@/utils/format";

export function DashboardPage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [2026, 2025, 2024];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;

  const hrBoard = useAsyncData(
    () => fetchLeaderboard({ year: activeYear, metric: "hr", min_ab: 100, limit: 5 }),
    [activeYear],
  );
  const soBoard = useAsyncData(
    () => fetchPitchingLeaderboard({ year: activeYear, metric: "so", min_ip: 20, limit: 5 }),
    [activeYear],
  );

  const trendYears = useMemo(() => [...seasons].sort((a, b) => a - b), [seasons]);

  const teamTrends = useAsyncData(async () => {
    const batting = await Promise.all(trendYears.map((y) => fetchSummary(y)));
    const pitching = await Promise.all(trendYears.map((y) => fetchPitchingSummary(y)));
    return batting.map((b, i) => ({
      year: b.season_year,
      teamAvg: toNum(b.team_avg),
      teamHr: b.team_hr,
      teamEra: toNum(pitching[i].team_era),
    }));
  }, [trendYears.join(",")]);

  const scatterData = useAsyncData(
    () => fetchPitchingStats({ year: activeYear, min_ip: 20, limit: 200, sort_by: "era", order: "asc" }),
    [activeYear],
  );

  if (seasonsState.loading) return <LoadingState />;

  const scatterPoints =
    scatterData.data?.items
      .map((p) => ({
        name: p.player_name,
        x: toNum(p.whip) ?? NaN,
        y: toNum(p.era) ?? NaN,
        playerPath: `/pitching/players/${encodeURIComponent(p.player_name)}`,
      }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) ?? [];

  return (
    <>
      <h2 className="page-title">대시보드</h2>
      <div className="toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
      </div>

      <div className="chart-grid">
        {hrBoard.data && (
          <HorizontalBarChart
            title={`${activeYear} 타자 홈런 Top 5`}
            items={hrBoard.data.items.map((p) => ({ name: p.player_name, value: p.hr }))}
          />
        )}
        {soBoard.data && (
          <HorizontalBarChart
            title={`${activeYear} 투수 탈삼진 Top 5`}
            items={soBoard.data.items.map((p) => ({ name: p.player_name, value: p.so }))}
          />
        )}
      </div>

      {teamTrends.data && (
        <MetricLineChart
          title="팀 추이 (2024–2026)"
          data={teamTrends.data}
          series={[
            { key: "teamAvg", name: "팀 타율", color: "#0747a6" },
            { key: "teamHr", name: "팀 HR", color: "#2e7d32" },
            { key: "teamEra", name: "팀 ERA", color: "#c62828" },
          ]}
        />
      )}

      {scatterData.error && <ErrorState message={scatterData.error} />}
      {scatterPoints.length > 0 && (
        <ScatterChart
          title={`${activeYear} 투수 WHIP vs ERA (IP≥20)`}
          xLabel="WHIP"
          yLabel="ERA"
          points={scatterPoints}
        />
      )}
    </>
  );
}