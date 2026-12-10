import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPitchingCompare, fetchPitchingSeasons } from "@/api/pitching";
import { SeasonSelect } from "@/components/SeasonSelect";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { PitchingCompareResponse } from "@/types/pitching";
import { PITCHING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { CompareVisualizationGallery } from "@/components/compare/CompareVisualizationGallery";
import { fmtRate } from "@/utils/format";

export function PitchingComparePage() {
  const seasonsState = useAsyncData(fetchPitchingSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [input, setInput] = useState("원태인,이승민");
  const [result, setResult] = useState<PitchingCompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const names = input.split(",").map((s) => s.trim()).filter(Boolean);
    if (names.length < 2 || names.length > 5) {
      setError("선수 2~5명을 입력하세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResult(await fetchPitchingCompare(activeYear, names));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "실패");
    } finally {
      setLoading(false);
    }
  }

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  return (
    <>
      <h2 className="page-title">투수 비교</h2>
      <form className="compare-form" onSubmit={onSubmit}>
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <label>
          선수 (쉼표)
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} />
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
                <th>ERA</th>
                <th>IP</th>
                <th>SO</th>
                <th>WHIP</th>
                <th>SV</th>
                <th>K/9</th>
              </tr>
            </thead>
            <tbody>
              {result.players.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link to={`/pitching/players/${encodeURIComponent(row.player_name)}`}>{row.player_name}</Link>
                  </td>
                  <td>{fmtRate(row.era, 2)}</td>
                  <td>{fmtRate(row.ip, 1)}</td>
                  <td>{row.so}</td>
                  <td>{fmtRate(row.whip, 2)}</td>
                  <td>{row.saves}</td>
                  <td>{fmtRate(row.k9, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && result.players.length >= 2 && (
        <CompareVisualizationGallery
          players={result.players}
          metrics={PITCHING_COMPARE_METRICS}
          mode="pitching"
          playerPath={(n) => `/pitching/players/${encodeURIComponent(n)}`}
        />
      )}
    </>
  );
}