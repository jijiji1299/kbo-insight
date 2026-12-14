import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchPlayerStats, fetchPlayerTrends } from "@/api/batting";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { HomonymPicker } from "@/components/HomonymPicker";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";
import { battingAbbrWithName } from "@/utils/battingGlossary";
export function PlayerPage() {
  const { playerId = "" } = useParams<{ playerId: string }>();
  const identifier = decodeURIComponent(playerId);
  const navigate = useNavigate();

  const statsState = useAsyncData(() => fetchPlayerStats(identifier), [identifier]);
  const trendsState = useAsyncData(() => fetchPlayerTrends(identifier), [identifier]);

  const ambiguous = statsState.ambiguous ?? trendsState.ambiguous;

  if (!identifier) return <EmptyState message="선수 정보가 없습니다." />;

  const title =
    trendsState.data?.display_name?.trim() ||
    statsState.data?.[0]?.display_name?.trim() ||
    trendsState.data?.player_name ||
    statsState.data?.[0]?.player_name ||
    identifier;

  return (
    <>
      <p>
        <Link to="/batting">← 시즌 기록</Link>
      </p>
      <h2 className="page-title">{title}</h2>

      {statsState.loading && <LoadingState />}
      {ambiguous && (
        <HomonymPicker
          detail={ambiguous}
          onPick={(c) => navigate(`/batting/players/${c.id}`, { replace: true })}
        />
      )}
      {statsState.error && !ambiguous && <ErrorState message={statsState.error} />}
      {statsState.data && statsState.data.length === 0 && <EmptyState />}

      {statsState.data && statsState.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시즌</th>
                <th>
                  <StatAbbr abbr="AVG" />
                </th>
                <th>
                  <StatAbbr abbr="G" />
                </th>
                <th>
                  <StatAbbr abbr="AB" />
                </th>
                <th>
                  <StatAbbr abbr="H" />
                </th>
                <th>
                  <StatAbbr abbr="HR" />
                </th>
                <th>
                  <StatAbbr abbr="RBI" />
                </th>
                <th>
                  <StatAbbr abbr="GPA" />
                </th>
                <th>
                  <StatAbbr abbr="ISOP" />
                </th>
                <th>
                  <StatAbbr abbr="XR" />
                </th>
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
      {trendsState.error && !ambiguous && <ErrorState message={trendsState.error} />}
      {trendsState.data && trendsState.data.trends.length > 0 && (
        <MetricLineChart
          title="타율 · GPA · 홈런"
          hint={`${battingAbbrWithName("AVG")}, ${battingAbbrWithName("GPA")}, ${battingAbbrWithName("HR")} — 시즌별 추이를 한눈에 비교합니다. 스케일이 달라 툴팁에서 실제 기록을 확인할 수 있습니다.`}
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