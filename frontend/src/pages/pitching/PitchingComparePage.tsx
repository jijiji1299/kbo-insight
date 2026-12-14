import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "@/api/client";
import { fetchPitchingCompare, fetchPitchingSeasons } from "@/api/pitching";
import { HomonymPicker } from "@/components/HomonymPicker";
import type { PlayerAmbiguousDetail, PlayerCandidate } from "@/types/player";
import { SeasonSelect } from "@/components/SeasonSelect";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { PitchingCompareResponse } from "@/types/pitching";
import { PITCHING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { CompareVisualizationGallery } from "@/components/compare/CompareVisualizationGallery";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtRate } from "@/utils/format";
import { pitchingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

export function PitchingComparePage() {
  const seasonsState = useAsyncData(fetchPitchingSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [input, setInput] = useState("원태인,이승민");
  const [result, setResult] = useState<PitchingCompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ambiguous, setAmbiguous] = useState<PlayerAmbiguousDetail | null>(null);
  const [compareTokens, setCompareTokens] = useState<string[]>([]);

  async function runCompare(tokens: string[]) {
    setLoading(true);
    setError(null);
    setAmbiguous(null);
    try {
      setResult(await fetchPitchingCompare(activeYear, tokens));
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.ambiguous) {
        setAmbiguous(err.ambiguous);
        setCompareTokens(tokens);
        return;
      }
      setError(err instanceof Error ? err.message : "실패");
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const names = input.split(",").map((s) => s.trim()).filter(Boolean);
    if (names.length < 2 || names.length > 5) {
      setError("선수 2~5명을 입력하세요.");
      return;
    }
    setCompareTokens(names);
    await runCompare(names);
  }

  function onPickHomonym(candidate: PlayerCandidate) {
    if (!ambiguous) return;
    const q = ambiguous.query;
    const base = compareTokens.length > 0 ? compareTokens : input.split(",").map((s) => s.trim()).filter(Boolean);
    const next = base.map((t) => (t === q ? String(candidate.id) : t));
    setInput(next.join(", "));
    setCompareTokens(next);
    void runCompare(next);
  }

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  return (
    <>
      <h2 className="page-title">투수 비교</h2>
      <p className="muted">
        같은 시즌 투수 2~5명을 쉼표로 입력해 {pitchingAbbrWithName("ERA")}·
        {pitchingAbbrWithName("WHIP")} 등으로 비교합니다.
      </p>
      <form className="compare-form" onSubmit={onSubmit}>
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <label>
          선수 (쉼표)
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} />
        </label>
        <button type="submit">비교</button>
      </form>
      {loading && <LoadingState />}
      {ambiguous && <HomonymPicker detail={ambiguous} onPick={onPickHomonym} />}
      {error && !ambiguous && <ErrorState message={error} />}
      {result && result.players.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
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
                <th>
                  <StatAbbr abbr="SV" context="pitching" />
                </th>
                <th>
                  <StatAbbr abbr="K/9" context="pitching" />
                </th>
              </tr>
            </thead>
            <tbody>
              {result.players.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link to={pitchingPlayerPath(row)}>{playerLabel(row)}</Link>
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
          playerPath={pitchingPlayerPath}
        />
      )}
    </>
  );
}