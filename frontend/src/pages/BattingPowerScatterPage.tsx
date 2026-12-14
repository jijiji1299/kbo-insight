import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { fetchPowerScatter, fetchSeasons } from "@/api/batting";
import { fetchTeams } from "@/api/teamCompare";
import { IsopGpaBubbleChart } from "@/components/charts/IsopGpaBubbleChart";
import { SeasonSelect } from "@/components/SeasonSelect";
import { TeamOpponentSelect } from "@/components/TeamOpponentSelect";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { fmtAvg, toNum } from "@/utils/format";
import { battingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { battingAbbrWithName } from "@/utils/battingGlossary";

const FOCUS_TEAM = "삼성";
type MinPaPreset = "100" | "200" | "qualified";

export function BattingPowerScatterPage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const teamsState = useAsyncData(fetchTeams, []);
  const opponentTeams = useMemo(
    () => (teamsState.data?.teams ?? []).filter((t) => t !== FOCUS_TEAM),
    [teamsState.data],
  );
  const [opponent, setOpponent] = useState("기아");

  const seasons = seasonsState.data?.seasons ?? [2026, 2025, 2024];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;

  const [team, setTeam] = useState<"all" | string>("all");
  const [minPaPreset, setMinPaPreset] = useState<MinPaPreset>("100");
  const [searchInput, setSearchInput] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    if (opponentTeams.length === 0) return;
    if (opponentTeams.includes(opponent)) return;
    setOpponent(opponentTeams.includes("기아") ? "기아" : opponentTeams[0]);
  }, [opponentTeams, opponent]);

  useEffect(() => {
    const t = window.setTimeout(() => setSearchDebounced(searchInput.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (team === "all" || team === FOCUS_TEAM) return;
    if (team !== opponent) setTeam("all");
  }, [opponent, team]);

  const scatterState = useAsyncData(
    () =>
      fetchPowerScatter({
        year: activeYear,
        team,
        opponent: team === "all" ? opponent : undefined,
        min_pa_preset: minPaPreset,
        q: searchDebounced || undefined,
      }),
    [activeYear, team, opponent, minPaPreset, searchDebounced],
  );

  const items = scatterState.data?.items ?? [];
  const qualifiedHint = useMemo(() => {
    const m = scatterState.data?.qualified_pa_by_team;
    if (!m || Object.keys(m).length === 0) return null;
    return Object.entries(m)
      .map(([t, pa]) => `${t} ${pa}PA`)
      .join(" · ");
  }, [scatterState.data]);

  const tableRows = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (a.team_name !== b.team_name) return a.team_name.localeCompare(b.team_name);
        return b.pa - a.pa;
      }),
    [items],
  );

  if (seasonsState.loading) return <LoadingState />;

  return (
    <>
      <p className="muted">
        기준 구단 {FOCUS_TEAM}. {FOCUS_TEAM}·{opponent} 타자의 {battingAbbrWithName("ISOP")}·
        {battingAbbrWithName("GPA")}를 비교합니다. 아래 차트에서 점 크기는{" "}
        {battingAbbrWithName("PA")}입니다.
      </p>

      <div className="toolbar power-scatter-toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={setYear} />
        <TeamOpponentSelect
          teams={opponentTeams}
          value={opponent}
          onChange={setOpponent}
          disabled={teamsState.loading}
        />
        <label>
          구단
          <select value={team} onChange={(e) => setTeam(e.target.value)}>
            <option value="all">
              전체 ({FOCUS_TEAM}+{opponent})
            </option>
            <option value={FOCUS_TEAM}>{FOCUS_TEAM}</option>
            <option value={opponent}>{opponent}</option>
          </select>
        </label>
        <label>
          최소 타석
          <select
            value={minPaPreset}
            onChange={(e) => setMinPaPreset(e.target.value as MinPaPreset)}
          >
            <option value="100">100 PA 이상</option>
            <option value="200">200 PA 이상</option>
            <option value="qualified">규정타석 (팀 경기×3.1)</option>
          </select>
        </label>
        <label className="power-scatter-toolbar__search">
          선수 검색
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="이름"
            autoComplete="off"
          />
        </label>
      </div>

      {minPaPreset === "qualified" && qualifiedHint && (
        <p className="muted">규정타석 기준: {qualifiedHint}</p>
      )}

      {scatterState.error && <ErrorState message={scatterState.error} />}
      {scatterState.loading && <LoadingState />}

      {scatterState.data && (
        <>
          <IsopGpaBubbleChart stats={items} />
          <p className="power-scatter-table-toggle">
            <label>
              <input
                type="checkbox"
                checked={showTable}
                onChange={(e) => setShowTable(e.target.checked)}
              />
              선수 목록 보기
            </label>
          </p>
          {showTable && (
            <div className="table-wrap">
              <h3 className="page-title page-title--sub">
                선수 목록 ({items.length}명, 구단당 최대 20명·PA 순)
              </h3>
              <table>
                <thead>
                  <tr>
                    <th>선수</th>
                    <th>구단</th>
                    <th>PA</th>
                    <th>ISOP</th>
                    <th>GPA</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <Link to={battingPlayerPath(row)}>{playerLabel(row)}</Link>
                      </td>
                      <td>{row.team_name}</td>
                      <td>{row.pa}</td>
                      <td>{row.isop == null ? "-" : fmtAvg(toNum(row.isop))}</td>
                      <td>{row.gpa == null ? "-" : fmtAvg(toNum(row.gpa))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}