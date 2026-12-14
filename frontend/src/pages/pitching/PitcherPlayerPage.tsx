import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchPitchingPlayerStats, fetchPitchingTrends } from "@/api/pitching";
import { DualAxisTrendChart } from "@/components/charts/DualAxisTrendChart";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { PitcherK9Bb9ScatterChart } from "@/components/charts/PitcherK9Bb9ScatterChart";
import { HomonymPicker } from "@/components/HomonymPicker";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtRate, toNum } from "@/utils/format";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";
import type { Numeric } from "@/types/pitching";

function hr9PerNine(hrAllowed: number, ip: Numeric): number | null {
  const ipNum = toNum(ip);
  if (ipNum == null || ipNum <= 0) return null;
  return (hrAllowed * 9) / ipNum;
}

export function PitcherPlayerPage() {
  const { playerId = "" } = useParams<{ playerId: string }>();
  const identifier = decodeURIComponent(playerId);
  const navigate = useNavigate();

  const statsState = useAsyncData(
    () => fetchPitchingPlayerStats(identifier),
    [identifier],
  );
  const trendsState = useAsyncData(() => fetchPitchingTrends(identifier), [identifier]);

  const ambiguous = statsState.ambiguous ?? trendsState.ambiguous;

  if (!identifier) return <EmptyState message="선수 정보 없음" />;

  const title =
    trendsState.data?.display_name?.trim() ||
    statsState.data?.[0]?.display_name?.trim() ||
    trendsState.data?.player_name ||
    statsState.data?.[0]?.player_name ||
    identifier;

  const trends = trendsState.data?.trends ?? [];

  const eraLineData = trends.map((t) => ({
    year: t.season_year,
    ERA: toNum(t.era),
  }));

  const whipLineData = trends.map((t) => ({
    year: t.season_year,
    WHIP: toNum(t.whip),
  }));

  const k9LineData = trends.map((t) => ({
    year: t.season_year,
    "K/9": toNum(t.k9),
  }));

  const combinedLineData = trends.map((t) => ({
    year: t.season_year,
    ERA: toNum(t.era),
    WHIP: toNum(t.whip),
    "K/9": toNum(t.k9),
  }));

  const hr9LineData =
    statsState.data
      ?.slice()
      .sort((a, b) => a.season_year - b.season_year)
      .map((row) => ({
        year: row.season_year,
        "HR/9": hr9PerNine(row.hr_allowed, row.ip),
      })) ?? [];

  const dualData =
    trendsState.data?.trends.map((t) => ({
      year: t.season_year,
      IP: toNum(t.ip),
      ERA: toNum(t.era),
    })) ?? [];

  return (
    <>
      <p>
        <Link to="/pitching">← 투수 기록</Link>
      </p>
      <h2 className="page-title">{title}</h2>

      {statsState.loading && <LoadingState />}
      {ambiguous && (
        <HomonymPicker
          detail={ambiguous}
          onPick={(c) => navigate(`/pitching/players/${c.id}`, { replace: true })}
        />
      )}
      {statsState.error && !ambiguous && <ErrorState message={statsState.error} />}

      {statsState.data && statsState.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시즌</th>
                <th>
                  <StatAbbr abbr="ERA" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="IP" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="SO" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="WHIP" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="W" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="SV" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="HLD" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="K/9" context="pitching" />
                </th>
              </tr>
            </thead>
            <tbody>
              {statsState.data.map((row) => (
                <tr key={row.id}>
                  <td>{row.season_year}</td>
                  <td>{fmtRate(row.era, 2)}</td>
                  <td>{fmtRate(row.ip, 1)}</td>
                  <td>{row.so}</td>
                  <td>{fmtRate(row.whip, 2)}</td>
                  <td>{row.wins}</td>
                  <td>{row.saves}</td>
                  <td>{row.holds}</td>
                  <td>{fmtRate(row.k9, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {trends.length > 0 && (
        <>
          <div className="chart-grid--triple">
            <MetricLineChart
              title="ERA"
              hint={`${pitchingAbbrWithName("ERA")} — 시즌별 평균자책점 추이입니다.`}
              data={eraLineData}
              series={[{ key: "ERA", name: "ERA", color: "#0747a6" }]}
              compact
              height={220}
            />
            <MetricLineChart
              title="WHIP"
              hint={`${pitchingAbbrWithName("WHIP")} — 시즌별 이닝당 출루 허용 추이입니다.`}
              data={whipLineData}
              series={[{ key: "WHIP", name: "WHIP", color: "#c62828" }]}
              compact
              height={220}
            />
            <MetricLineChart
              title="K/9"
              hint={`${pitchingAbbrWithName("K/9")} — 시즌별 9이닝당 삼진 추이입니다. 높을수록 탈삼진 능력이 좋습니다.`}
              data={k9LineData}
              series={[{ key: "K/9", name: "K/9", color: "#2e7d32" }]}
              compact
              height={220}
            />
          </div>
          <MetricLineChart
            title="ERA · WHIP · K/9"
            hint={`${pitchingAbbrWithName("ERA")}, ${pitchingAbbrWithName("WHIP")}, ${pitchingAbbrWithName("K/9")}을 한눈에 비교합니다. 스케일이 달라 지표별 최소–최대를 0–100으로 정규화했으며, 툴팁에서 실제 기록을 확인할 수 있습니다.`}
            data={combinedLineData}
            normalize
            series={[
              { key: "ERA", name: "ERA", color: "#0747a6" },
              { key: "WHIP", name: "WHIP", color: "#c62828" },
              { key: "K/9", name: "K/9", color: "#2e7d32" },
            ]}
          />
          <PitcherK9Bb9ScatterChart trends={trends} />
          {hr9LineData.length > 0 && (
            <MetricLineChart
              title="HR/9 추이"
              hint={`${pitchingAbbrWithName("HR/9")} — 피홈런 허용×9÷${pitchingAbbrWithName("IP")}으로 계산한 시즌별 추이입니다.`}
              data={hr9LineData}
              series={[{ key: "HR/9", name: "HR/9", color: "#6a1b9a" }]}
            />
          )}
          <DualAxisTrendChart
            title="이닝(IP) vs ERA"
            hint={`${pitchingAbbrWithName("IP")}과 ${pitchingAbbrWithName("ERA")}를 함께 봅니다. 시즌별 역할·효율 변화를 확인할 수 있습니다.`}
            data={dualData}
          />
        </>
      )}
    </>
  );
}