import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  fetchTeamCompareLeaderboards,
  fetchTeamCompareOverview,
  fetchTeamCompareTrends,
  fetchTeamInsights,
  fetchTeams,
} from "@/api/teamCompare";
import { fetchSeasons } from "@/api/batting";
import { CompareRadarChart } from "@/components/charts/compare/CompareRadarChart";
import { CompareSideBySideBars } from "@/components/charts/compare/CompareSideBySideBars";
import { CompareTeamMetricShareChart } from "@/components/charts/compare/CompareTeamMetricShareChart";
import { TeamComparePitcherCharts } from "@/components/compare/TeamComparePitcherCharts";
import { TeamComparePlayerCharts } from "@/components/compare/TeamComparePlayerCharts";
import { TeamCompareTeamCharts } from "@/components/compare/TeamCompareTeamCharts";
import { ButterflyChart } from "@/components/charts/compare/ButterflyChart";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import {
  TEAM_BATTING_METRICS,
  TEAM_PITCHING_METRICS,
} from "@/components/compare/teamCompareMetrics";
import { buildRadarRows, buildTeamMetricShareRows } from "@/components/compare/teamCompareViz";
import { compareTeamColors } from "@/constants/teamColors";
import { SeasonSelect } from "@/components/SeasonSelect";
import { TeamOpponentSelect } from "@/components/TeamOpponentSelect";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import { fmtRate, toNum } from "@/utils/format";
import { battingPlayerPath } from "@/utils/playerDisplay";
import { battingAbbrWithName } from "@/utils/battingGlossary";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

const FOCUS_TEAM = "삼성";

function playerLink(id: number) {
  return battingPlayerPath({ player_id: id, player_name: "" });
}

export function TeamComparePage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const teamsState = useAsyncData(fetchTeams, []);
  const seasons = seasonsState.data?.seasons ?? [2026, 2025, 2024];
  const opponentTeams = useMemo(
    () => (teamsState.data?.teams ?? []).filter((t) => t !== FOCUS_TEAM),
    [teamsState.data],
  );

  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;
  const [opponent, setOpponent] = useState("기아");
  const [minAb, setMinAb] = useState(100);
  const [minIp, setMinIp] = useState(20);

  useEffect(() => {
    if (opponentTeams.length === 0) return;
    if (opponentTeams.includes(opponent)) return;
    setOpponent(opponentTeams.includes("기아") ? "기아" : opponentTeams[0]);
  }, [opponentTeams, opponent]);

  const overviewState = useAsyncData(
    () => fetchTeamCompareOverview({ year: activeYear, opponent }),
    [activeYear, opponent],
  );
  const trendsState = useAsyncData(
    () => fetchTeamCompareTrends({ opponent }),
    [opponent],
  );
  const boardsState = useAsyncData(
    () =>
      fetchTeamCompareLeaderboards({
        year: activeYear,
        opponent,
        min_ab: minAb,
        min_ip: minIp,
        limit: 15,
      }),
    [activeYear, opponent, minAb, minIp],
  );
  const insightsState = useAsyncData(
    () => fetchTeamInsights({ year: activeYear, opponent, min_ab: minAb, top_n: 5 }),
    [activeYear, opponent, minAb],
  );
  const overview = overviewState.data;
  const focusName = overview?.focus_team ?? FOCUS_TEAM;
  const opponentName = overview?.opponent_team ?? opponent;

  const teamColors = useMemo(
    () => compareTeamColors(focusName, opponentName),
    [focusName, opponentName],
  );

  const metricShare = useMemo(() => {
    if (!overview) return [];
    return buildTeamMetricShareRows(overview.focus, overview.opponent);
  }, [overview]);

  const radar = useMemo(() => {
    if (!overview) return null;
    return {
      rows: buildRadarRows(overview.focus, overview.opponent, focusName, opponentName),
      players: [
        { name: focusName, color: teamColors.focus },
        { name: opponentName, color: teamColors.opponent },
      ],
    };
  }, [overview, focusName, opponentName, teamColors.focus, teamColors.opponent]);

  const trendAvg = useMemo(() => {
    const pts = trendsState.data?.points ?? [];
    return pts.map((p) => ({
      year: p.season_year,
      [focusName]: toNum(p.focus_team_avg),
      [opponentName]: toNum(p.opponent_team_avg),
    }));
  }, [trendsState.data, focusName, opponentName]);

  const trendEra = useMemo(() => {
    const pts = trendsState.data?.points ?? [];
    return pts.map((p) => ({
      year: p.season_year,
      [focusName]: toNum(p.focus_team_era),
      [opponentName]: toNum(p.opponent_team_era),
    }));
  }, [trendsState.data, focusName, opponentName]);

  const butterflyData = useMemo(() => {
    const ins = insightsState.data;
    if (!ins) return [];
    const len = Math.max(ins.top_batters_focus.length, ins.top_batters_opponent.length);
    const rows: {
      metric: string;
      left: number;
      right: number;
      leftLabel: string;
      rightLabel: string;
    }[] = [];
    for (let i = 0; i < len; i++) {
      const f = ins.top_batters_focus[i];
      const o = ins.top_batters_opponent[i];
      rows.push({
        metric: `${i + 1}위`,
        left: toNum(f?.gpa) ?? 0,
        right: toNum(o?.gpa) ?? 0,
        leftLabel: f ? `${f.player_name} ${fmtRate(f.gpa)}` : "—",
        rightLabel: o ? `${o.player_name} ${fmtRate(o.gpa)}` : "—",
      });
    }
    return rows;
  }, [insightsState.data]);

  if (seasonsState.loading) return <LoadingState />;

  return (
    <>
      <h2 className="page-title">구단 비교</h2>
      <p className="muted">기준 구단은 삼성입니다. 상대 구단을 선택하세요.</p>
      <StreamToolbar
        seasons={seasons}
        activeYear={activeYear}
        onYearChange={setYear}
        opponentTeams={opponentTeams}
        opponent={opponent}
        onOpponentChange={setOpponent}
        teamsLoading={teamsState.loading}
        minAb={minAb}
        minIp={minIp}
        onMinAb={setMinAb}
        onMinIp={setMinIp}
      />

      {overviewState.error && <ErrorState message={overviewState.error} />}
      {overviewState.loading && <LoadingState />}

      {overview && (
        <section>
          <h3 className="page-title page-title--sub">
            팀 전력 — {focusName} vs {opponentName} ({activeYear})
          </h3>
          <div className="chart-grid chart-grid--compare">
            <CompareTeamMetricShareChart
              title="지표별 상대 비중"
              hint={`두 구단 합 대비 비율(%)입니다. ${pitchingAbbrWithName("ERA")}·${pitchingAbbrWithName("WHIP")}은 낮을수록 유리하게 반영하며, 막대 숫자는 원시 기록입니다.`}
              focusName={focusName}
              opponentName={opponentName}
              focusColor={teamColors.focus}
              opponentColor={teamColors.opponent}
              data={metricShare}
            />
            {radar && (
              <CompareRadarChart
                title="팀 프로필 레이더"
                hint={`축은 두 구단 간 상대 비중(0–100)입니다. ${pitchingAbbrWithName("ERA")}·${pitchingAbbrWithName("WHIP")}은 낮을수록 유리합니다.`}
                data={radar.rows}
                players={radar.players}
              />
            )}
          </div>
          <div className="chart-grid chart-grid--compare">
            <CompareSideBySideBars
              title="타격 지표 (실제 값)"
              hint={`팀 타격 원시 기록입니다. ${battingAbbrWithName("AVG")}, ${battingAbbrWithName("HR")} 등 지표를 나란히 봅니다.`}
              players={[overview.focus, overview.opponent]}
              names={[focusName, opponentName]}
              metrics={TEAM_BATTING_METRICS}
              colors={[teamColors.focus, teamColors.opponent]}
            />
            <CompareSideBySideBars
              title="투구 지표 (실제 값)"
              hint={`팀 투구 원시 기록입니다. ${pitchingAbbrWithName("ERA")}, ${pitchingAbbrWithName("WHIP")} 등을 나란히 봅니다.`}
              players={[overview.focus, overview.opponent]}
              names={[focusName, opponentName]}
              metrics={TEAM_PITCHING_METRICS}
              colors={[teamColors.focus, teamColors.opponent]}
            />
          </div>
          <TeamCompareTeamCharts focus={overview.focus} opponent={overview.opponent} />
        </section>
      )}

      {trendsState.data && trendAvg.length > 0 && (
        <section>
          <h3 className="page-title page-title--sub">다년 추세</h3>
          <p className="muted">선택한 상대 구단과 시즌별 팀 기록 추이를 비교합니다.</p>
          <div className="chart-grid chart-grid--compare">
            <MetricLineChart
              title="팀 타율 추이"
              hint={`팀 ${battingAbbrWithName("AVG")} — 시즌별 추이입니다.`}
              data={trendAvg}
              series={[
                { key: focusName, name: focusName, color: teamColors.focus },
                { key: opponentName, name: opponentName, color: teamColors.opponent },
              ]}
            />
            <MetricLineChart
              title="팀 ERA 추이"
              hint={`팀 ${pitchingAbbrWithName("ERA")} — 시즌별 추이입니다.`}
              data={trendEra}
              series={[
                { key: focusName, name: focusName, color: teamColors.focus },
                { key: opponentName, name: opponentName, color: teamColors.opponent },
              ]}
            />
          </div>
        </section>
      )}

      {boardsState.error && <ErrorState message={boardsState.error} />}
      {boardsState.loading && <LoadingState />}

      {boardsState.data && (
        <section>
          <h3 className="page-title page-title--sub">선수단 비교</h3>
          <TeamComparePlayerCharts
            focusBatting={boardsState.data.focus.batting}
            opponentBatting={boardsState.data.opponent.batting}
            focusTeam={focusName}
            opponentTeam={opponentName}
          />
          <TeamComparePitcherCharts
            focusPitching={boardsState.data.focus.pitching}
            opponentPitching={boardsState.data.opponent.pitching}
            focusTeam={focusName}
            opponentTeam={opponentName}
          />
          <details className="compare-details">
            <summary>전체 순위표 ({boardsState.data.limit}명)</summary>
            <div className="compare-columns">
              <RankTable
                title={`${focusName} 타자 GPA`}
                rows={boardsState.data.focus.batting}
                value={(r) => fmtRate(r.gpa)}
              />
              <RankTable
                title={`${opponentName} 타자 GPA`}
                rows={boardsState.data.opponent.batting}
                value={(r) => fmtRate(r.gpa)}
              />
            </div>
            <div className="compare-columns">
              <RankTable
                title={`${focusName} 투수 ERA`}
                rows={boardsState.data.focus.pitching}
                value={(r) => fmtRate(r.era, 2)}
              />
              <RankTable
                title={`${opponentName} 투수 ERA`}
                rows={boardsState.data.opponent.pitching}
                value={(r) => fmtRate(r.era, 2)}
              />
            </div>
          </details>
          <p className="muted">동일 포지션·WAR는 데이터 미보유로 제외했습니다.</p>
        </section>
      )}

      {insightsState.data && (
        <section>
          <h3 className="page-title page-title--sub">강점 분석</h3>
          {insightsState.data.top_batter_overall && (
            <div className="insight-callout">
              MVP 타자:{" "}
              <Link to={playerLink(insightsState.data.top_batter_overall.player_id)}>
                {insightsState.data.top_batter_overall.display_name ||
                  insightsState.data.top_batter_overall.player_name}
              </Link>{" "}
              ({insightsState.data.top_batter_overall.team_name}, GPA{" "}
              {fmtRate(insightsState.data.top_batter_overall.gpa)})
            </div>
          )}
          <div className="insight-cards">
            {insightsState.data.summaries.map((line) => (
              <div key={line} className="insight-card">
                {line}
              </div>
            ))}
          </div>
          {butterflyData.length > 0 && (
            <ButterflyChart
              title={`상위 타자 GPA (min AB ${minAb})`}
              hint={`${battingAbbrWithName("GPA")} 상위 타자 비교입니다. 좌: ${focusName}, 우: ${opponentName}.`}
              nameA={focusName}
              nameB={opponentName}
              data={butterflyData}
            />
          )}
        </section>
      )}
    </>
  );
}

function StreamToolbar(props: {
  seasons: number[];
  activeYear: number;
  onYearChange: (y: number | null) => void;
  opponentTeams: string[];
  opponent: string;
  onOpponentChange: (t: string) => void;
  teamsLoading: boolean;
  minAb: number;
  minIp: number;
  onMinAb: (n: number) => void;
  onMinIp: (n: number) => void;
}) {
  return (
    <div className="toolbar">
      <SeasonSelect seasons={props.seasons} value={props.activeYear} onChange={props.onYearChange} />
      <TeamOpponentSelect
        teams={props.opponentTeams}
        value={props.opponent}
        onChange={props.onOpponentChange}
        disabled={props.teamsLoading}
      />
      <label>
        min AB
        <input
          type="number"
          min={0}
          value={props.minAb}
          onChange={(e) => props.onMinAb(Number(e.target.value))}
        />
      </label>
      <label>
        min IP
        <input
          type="number"
          min={0}
          value={props.minIp}
          onChange={(e) => props.onMinIp(Number(e.target.value))}
        />
      </label>
    </div>
  );
}

function RankTable<T extends { player_id: number; player_name: string; display_name?: string | null }>({
  title,
  rows,
  value,
}: {
  title: string;
  rows: T[];
  value: (row: T) => string;
}) {
  return (
    <div className="table-wrap">
      <h4 className="muted">{title}</h4>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>선수</th>
            <th>값</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.player_id}>
              <td>{i + 1}</td>
              <td>
                <Link to={playerLink(r.player_id)}>{r.display_name?.trim() || r.player_name}</Link>
              </td>
              <td>{value(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}