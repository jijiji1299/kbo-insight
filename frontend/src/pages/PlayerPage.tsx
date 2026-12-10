import { Link, useParams } from "react-router-dom";
import { fetchPlayerStats, fetchPlayerTrends } from "@/api/batting";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";

export function PlayerPage() {
  const { playerName = "" } = useParams<{ playerName: string }>();
  const name = decodeURIComponent(playerName);

  const statsState = useAsyncData(() => fetchPlayerStats(name), [name]);
  const trendsState = useAsyncData(() => fetchPlayerTrends(name), [name]);

  if (!name) return <EmptyState message="선수명이 없습니다." />;

  return (
    <>
      <p>
        <Link to="/">← 시즌 기록</Link>
      </p>
      <h2 className="page-title">{name}</h2>

      {statsState.loading && <LoadingState />}
      {statsState.error && <ErrorState message={statsState.error} />}
      {statsState.data && statsState.data.length === 0 && <EmptyState />}

      {statsState.data && statsState.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시즌</th>
                <th>AVG</th>
                <th>G</th>
                <th>AB</th>
                <th>H</th>
                <th>HR</th>
                <th>RBI</th>
                <th>GPA</th>
                <th>ISOP</th>
                <th>XR</th>
              </tr>
            </thead>
            <tbody>
              {statsState.data.map((row) => (
                <tr key={row.id}>
                  <td>{row.season_year}</td>
                  <td>{fmtAvg(row.avg)}</td>
                  <td>{row.games}</td>
                  <td>{row.ab}</td>
                  <td>{row.hits}</td>
                  <td>{row.hr}</td>
                  <td>{row.rbi}</td>
                  <td>{fmtRate(row.gpa)}</td>
                  <td>{fmtRate(row.isop)}</td>
                  <td>{fmtRate(row.xr, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {trendsState.loading && <LoadingState label="트렌드 불러오는 중…" />}
      {trendsState.error && <ErrorState message={trendsState.error} />}
      {trendsState.data && trendsState.data.trends.length > 0 && (
        <MetricLineChart
          title="타율 · GPA · 홈런"
          data={trendsState.data.trends.map((t) => ({
            year: t.season_year,
            AVG: toNum(t.avg),
            GPA: toNum(t.gpa),
            HR: t.hr,
          }))}
          series={[
            { key: "AVG", name: "AVG", color: "#0747a6" },
            { key: "GPA", name: "GPA", color: "#2e7d32" },
            { key: "HR", name: "HR", color: "#c62828" },
          ]}
        />
      )}
    </>
  );
}