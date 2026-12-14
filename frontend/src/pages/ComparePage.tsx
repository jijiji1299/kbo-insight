import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "@/api/client";
import { fetchCompare, fetchSeasons } from "@/api/batting";
import { HomonymPicker } from "@/components/HomonymPicker";
import { SeasonSelect } from "@/components/SeasonSelect";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import type { PlayerAmbiguousDetail, PlayerCandidate } from "@/types/player";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { CompareResponse } from "@/types/batting";
import { BATTING_COMPARE_METRICS } from "@/components/compare/compareMetrics";
import { CompareVisualizationGallery } from "@/components/compare/CompareVisualizationGallery";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtAvg, fmtRate } from "@/utils/format";
import { battingPlayerPath, playerLabel } from "@/utils/playerDisplay";

export function ComparePage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [input, setInput] = useState("구자욱,디아즈");
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ambiguous, setAmbiguous] = useState<PlayerAmbiguousDetail | null>(null);
  const [compareTokens, setCompareTokens] = useState<string[]>([]);

  async function runCompare(tokens: string[]) {
    setLoading(true);
    setError(null);
    setAmbiguous(null);
    try {
      const data = await fetchCompare(activeYear, tokens);
      setResult(data);
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.ambiguous) {
        setAmbiguous(err.ambiguous);
        setCompareTokens(tokens);
        return;
      }
      setError(err instanceof Error ? err.message : "비교 실패");
    } finally {
      setLoading(false);
    }
  }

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
      <p className="muted">
        같은 시즌 타자 2~5명을 쉼표로 입력해 기록·차트로 비교합니다. 동명이인은 후보에서
        선택합니다.
      </p>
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
      {ambiguous && <HomonymPicker detail={ambiguous} onPick={onPickHomonym} />}
      {error && !ambiguous && <ErrorState message={error} />}

      {result && result.players.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>선수</th>
                <th>
                  <StatAbbr abbr="AVG" />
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
                <th>
                  <StatAbbr abbr="BB/K" />
                </th>
              </tr>
            </thead>
            <tbody>
              {result.players.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link to={battingPlayerPath(row)}>{playerLabel(row)}</Link>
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
          playerPath={battingPlayerPath}
        />
      )}
      {result && result.players.length === 0 && <EmptyState />}
    </>
  );
}