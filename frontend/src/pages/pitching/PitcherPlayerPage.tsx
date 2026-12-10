import { Link, useParams } from "react-router-dom";
import { fetchPitchingPlayerStats, fetchPitchingTrends } from "@/api/pitching";
import { DualAxisTrendChart } from "@/components/charts/DualAxisTrendChart";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { fmtRate } from "@/utils/format";
import { toNum } from "@/utils/format";

export function PitcherPlayerPage() {
  const { playerName = "" } = useParams<{ playerName: string }>();
  const name = decodeURIComponent(playerName);

  const statsState = useAsyncData(() => fetchPitchingPlayerStats(name), [name]);
  const trendsState = useAsyncData(() => fetchPitchingTrends(name), [name]);

  if (!name) return <EmptyState message="선수명 없음" />;

  const lineData =
    trendsState.data?.trends.map((t) => ({
      year: t.season_year,
      ERA: toNum(t.era),
      WHIP: toNum(t.whip),
      K9: toNum(t.k9),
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
      <h2 className="page-title">{name}</h2>

      {statsState.loading && <LoadingState />}
      {statsState.error && <ErrorState message={statsState.error} />}

      {statsState.data && statsState.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시즌</th>
                <th>ERA</th>
                <th>IP</th>
                <th>SO</th>
                <th>WHIP</th>
                <th>W</th>
                <th>SV</th>
                <th>HLD</th>
                <th>K/9</th>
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

      {trendsState.data && trendsState.data.trends.length > 0 && (
        <>
          <MetricLineChart
            title="ERA · WHIP · K/9"
            data={lineData}
            series={[
              { key: "ERA", name: "ERA", color: "#0747a6" },
              { key: "WHIP", name: "WHIP", color: "#c62828" },
              { key: "K9", name: "K/9", color: "#2e7d32" },
            ]}
          />
          <DualAxisTrendChart title="이닝(IP) vs ERA" data={dualData} />
        </>
      )}
    </>
  );
}