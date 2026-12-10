import { useState } from "react";
import { Link } from "react-router-dom";
import { fetchLeaderboard, fetchSeasons } from "@/api/batting";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { SeasonSelect } from "@/components/SeasonSelect";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { LeaderboardMetric } from "@/types/batting";
import { fmtAvg, fmtRate, toNum } from "@/utils/format";

const METRICS: { value: LeaderboardMetric; label: string }[] = [
  { value: "avg", label: "타율" },
  { value: "hr", label: "홈런" },
  { value: "rbi", label: "타점" },
  { value: "gpa", label: "GPA" },
  { value: "isop", label: "ISOP" },
  { value: "xr", label: "XR" },
  { value: "hits", label: "안타" },
];

export function LeaderboardPage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [metric, setMetric] = useState<LeaderboardMetric>("hr");
  const [minAb, setMinAb] = useState(100);
  const [limit, setLimit] = useState(10);

  const boardState = useAsyncData(
    () => fetchLeaderboard({ year: activeYear, metric, min_ab: minAb, limit }),
    [activeYear, metric, minAb, limit],
  );

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  const chartItems =
    boardState.data?.items.map((p) => {
      let value = 0;
      switch (metric) {
        case "avg":
          value = toNum(p.avg) ?? 0;
          break;
        case "hr":
          value = p.hr;
          break;
        case "rbi":
          value = p.rbi;
          break;
        case "gpa":
          value = toNum(p.gpa) ?? 0;
          break;
        case "isop":
          value = toNum(p.isop) ?? 0;
          break;
        case "xr":
          value = toNum(p.xr) ?? 0;
          break;
        case "hits":
          value = p.hits;
          break;
        default:
          value = 0;
      }
      return { name: p.player_name, value };
    }) ?? [];

  return (
    <>
      <h2 className="page-title">리더보드</h2>
      <div className="toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <label>
          지표
          <select value={metric} onChange={(e) => setMetric(e.target.value as LeaderboardMetric)}>
            {METRICS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          최소 AB
          <input type="number" min={0} value={minAb} onChange={(e) => setMinAb(Number(e.target.value))} />
        </label>
        <label>
          Top
          <input type="number" min={1} max={50} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
        </label>
      </div>

      {boardState.loading && <LoadingState />}
      {boardState.error && <ErrorState message={boardState.error} />}

      {chartItems.length > 0 && (
        <HorizontalBarChart
          title={`${activeYear} ${METRICS.find((m) => m.value === metric)?.label} Top ${limit}`}
          items={chartItems}
          lowerIsBetter={metric === "avg"}
        />
      )}

      {boardState.data && boardState.data.items.length === 0 && <EmptyState />}

      {boardState.data && boardState.data.items.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>선수</th>
                <th>AVG</th>
                <th>AB</th>
                <th>HR</th>
                <th>RBI</th>
                <th>GPA</th>
                <th>XR</th>
              </tr>
            </thead>
            <tbody>
              {boardState.data.items.map((row, i) => (
                <tr key={row.id}>
                  <td>{i + 1}</td>
                  <td>
                    <Link to={`/players/${encodeURIComponent(row.player_name)}`}>{row.player_name}</Link>
                  </td>
                  <td>{fmtAvg(row.avg)}</td>
                  <td>{row.ab}</td>
                  <td>{row.hr}</td>
                  <td>{row.rbi}</td>
                  <td>{fmtRate(row.gpa)}</td>
                  <td>{fmtRate(row.xr, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}