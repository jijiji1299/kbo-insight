import { useState } from "react";
import { Link } from "react-router-dom";
import { fetchPitchingLeaderboard, fetchPitchingSeasons } from "@/api/pitching";
import { HorizontalBarChart } from "@/components/charts/HorizontalBarChart";
import { SeasonSelect } from "@/components/SeasonSelect";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { PitchingLeaderboardMetric, PitchingStat } from "@/types/pitching";
import { fmtRate, toNum } from "@/utils/format";
import { StatAbbr } from "@/components/StatAbbr";
import { pitchingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

const METRIC_ABBR: Partial<Record<PitchingLeaderboardMetric, string>> = {
  era: "ERA",
  whip: "WHIP",
  so: "SO",
  saves: "SV",
  holds: "HLD",
  k9: "K/9",
};

const METRICS: { value: PitchingLeaderboardMetric; label: string }[] = [
  { value: "era", label: "ERA" },
  { value: "so", label: "탈삼진" },
  { value: "whip", label: "WHIP" },
  { value: "saves", label: "세이브" },
  { value: "holds", label: "홀드" },
  { value: "k9", label: "K/9" },
];

function metricValue(metric: PitchingLeaderboardMetric, item: PitchingStat): number {
  switch (metric) {
    case "era":
      return toNum(item.era) ?? 99;
    case "whip":
      return toNum(item.whip) ?? 99;
    case "so":
      return item.so;
    case "saves":
      return item.saves;
    case "holds":
      return item.holds;
    case "k9":
      return toNum(item.k9) ?? 0;
    default:
      return 0;
  }
}

export function PitchingLeaderboardPage() {
  const seasonsState = useAsyncData(fetchPitchingSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [metric, setMetric] = useState<PitchingLeaderboardMetric>("so");
  const [minIp, setMinIp] = useState(20);
  const [limit, setLimit] = useState(10);

  const boardState = useAsyncData(
    () => fetchPitchingLeaderboard({ year: activeYear, metric, min_ip: minIp, limit }),
    [activeYear, metric, minIp, limit],
  );

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  const chartItems =
    boardState.data?.items.map((p) => ({
      name: playerLabel(p),
      value: metricValue(metric, p),
    })) ?? [];

  const lowerBetter = metric === "era" || metric === "whip";

  return (
    <>
      <h2 className="page-title">투수 리더보드</h2>
      <p className="muted">
        시즌·지표·{pitchingAbbrWithName("IP")} 조건으로 투수 순위를 봅니다.
      </p>
      <div className="toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <label>
          지표
          <select value={metric} onChange={(e) => setMetric(e.target.value as PitchingLeaderboardMetric)}>
            {METRICS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          최소 IP
          <input type="number" min={0} value={minIp} onChange={(e) => setMinIp(Number(e.target.value))} />
        </label>
        <label>
          Top
          <input type="number" min={1} max={20} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
        </label>
      </div>

      {boardState.loading && <LoadingState />}
      {boardState.error && <ErrorState message={boardState.error} />}

      {chartItems.length > 0 && (
        <HorizontalBarChart
          title={`${activeYear} ${METRICS.find((m) => m.value === metric)?.label} Top ${limit}`}
          hint={
            METRIC_ABBR[metric]
              ? `${pitchingAbbrWithName(METRIC_ABBR[metric])} — 설정한 최소 IP를 넘은 선수 중 상위 ${limit}명입니다.`
              : undefined
          }
          items={chartItems}
          lowerIsBetter={lowerBetter}
        />
      )}

      {boardState.data && boardState.data.items.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>선수</th>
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
              </tr>
            </thead>
            <tbody>
              {boardState.data.items.map((row, i) => (
                <tr key={row.id}>
                  <td>{i + 1}</td>
                  <td>
                    <Link to={pitchingPlayerPath(row)}>{playerLabel(row)}</Link>
                  </td>
                  <td>{fmtRate(row.era, 2)}</td>
                  <td>{fmtRate(row.ip, 1)}</td>
                  <td>{row.so}</td>
                  <td>{fmtRate(row.whip, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {boardState.data?.items.length === 0 && <EmptyState />}
    </>
  );
}