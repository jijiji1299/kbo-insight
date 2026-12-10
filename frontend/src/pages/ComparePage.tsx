import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCompare, fetchSeasons } from "@/api/batting";
import { SeasonSelect } from "@/components/SeasonSelect";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { CompareResponse } from "@/types/batting";
import { BATTING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { CompareVisualizationGallery } from "@/components/compare/CompareVisualizationGallery";
import { fmtAvg, fmtRate } from "@/utils/format";

export function ComparePage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [input, setInput] = useState("구자욱,디아즈");
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const names = input
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length < 2 || names.length > 5) {
      setError("선수는 2~5명을 쉼표로 구분해 입력하세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCompare(activeYear, names);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "비교 실패");
    } finally {
      setLoading(false);
    }
  }

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  return (
    <>
      <h2 className="page-title">선수 비교</h2>
      <form className="compare-form" onSubmit={onSubmit}>
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <label>
          선수 (쉼표 구분)
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="구자욱, 디아즈, 김영웅"
          />
        </label>
        <button type="submit">비교</button>
      </form>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}

      {result && result.players.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>선수</th>
                <th>AVG</th>
                <th>AB</th>
                <th>H</th>
                <th>HR</th>
                <th>RBI</th>
                <th>GPA</th>
                <th>ISOP</th>
                <th>XR</th>
                <th>BB/K</th>
              </tr>
            </thead>
            <tbody>
              {result.players.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link to={`/players/${encodeURIComponent(row.player_name)}`}>{row.player_name}</Link>
                  </td>
                  <td>{fmtAvg(row.avg)}</td>
                  <td>{row.ab}</td>
                  <td>{row.hits}</td>
                  <td>{row.hr}</td>
                  <td>{row.rbi}</td>
                  <td>{fmtRate(row.gpa)}</td>
                  <td>{fmtRate(row.isop)}</td>
                  <td>{fmtRate(row.xr, 1)}</td>
                  <td>{fmtRate(row.bb_k, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && result.players.length >= 2 && (
        <CompareVisualizationGallery
          players={result.players}
          metrics={BATTING_COMPARE_METRICS}
          mode="batting"
          playerPath={(n) => `/players/${encodeURIComponent(n)}`}
        />
      )}
      {result && result.players.length === 0 && <EmptyState />}
    </>
  );
}