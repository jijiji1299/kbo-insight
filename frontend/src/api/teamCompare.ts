import { getJson } from "@/api/client";
import type { BattingStat } from "@/types/batting";
import type { BattingSummaryResponse } from "@/types/batting";
import type { PitchingStat } from "@/types/pitching";
import type { Numeric } from "@/types/batting";

export interface PitchingSummaryTeam {
  season_year: number;
  team_name?: string;
  player_count: number;
  team_ip: Numeric;
  team_so: number;
  team_er: number;
  team_hr: number;
  team_era: Numeric;
  team_whip: Numeric;
}

export interface TeamSideSummary {
  team_name: string;
  batting: BattingSummaryResponse & { team_slg?: Numeric };
  pitching: PitchingSummaryTeam;
}

export interface TeamCompareOverview {
  season_year: number;
  focus_team: string;
  opponent_team: string;
  focus: TeamSideSummary;
  opponent: TeamSideSummary;
}

export interface DualLeaderboardSide {
  team_name: string;
  batting_metric: string;
  pitching_metric: string;
  batting: BattingStat[];
  pitching: PitchingStat[];
}

export interface TeamCompareLeaderboards {
  season_year: number;
  min_ab: number;
  min_ip: number;
  limit: number;
  focus: DualLeaderboardSide;
  opponent: DualLeaderboardSide;
}

export interface TopBatterEntry {
  player_id: number;
  player_name: string;
  display_name?: string | null;
  team_name: string;
  gpa: Numeric;
  xr: Numeric;
  hr: number;
  avg: Numeric;
}

export interface TeamInsights {
  season_year: number;
  focus_team: string;
  opponent_team: string;
  focus_higher_slg: boolean | null;
  opponent_better_pitching: boolean | null;
  summaries: string[];
  top_batter_focus: TopBatterEntry | null;
  top_batter_opponent: TopBatterEntry | null;
  top_batter_overall: TopBatterEntry | null;
  top_batters_focus: TopBatterEntry[];
  top_batters_opponent: TopBatterEntry[];
}

export function fetchTeams(): Promise<{ teams: string[] }> {
  return getJson("/api/teams");
}

export function fetchTeamCompareOverview(params: {
  year: number;
  focus?: string;
  opponent?: string;
}): Promise<TeamCompareOverview> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.focus) q.set("focus", params.focus);
  if (params.opponent) q.set("opponent", params.opponent);
  return getJson(`/api/teams/compare/overview?${q}`);
}

export interface TeamCompareTrendPoint {
  season_year: number;
  focus_team_avg: Numeric;
  opponent_team_avg: Numeric;
  focus_team_slg: Numeric;
  opponent_team_slg: Numeric;
  focus_team_era: Numeric;
  opponent_team_era: Numeric;
}

export interface TeamCompareTrends {
  focus_team: string;
  opponent_team: string;
  points: TeamCompareTrendPoint[];
}

export function fetchTeamCompareLeaderboards(params: {
  year: number;
  opponent?: string;
  min_ab?: number;
  min_ip?: number;
  limit?: number;
  batting_metric?: string;
  pitching_metric?: string;
}): Promise<TeamCompareLeaderboards> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.opponent) q.set("opponent", params.opponent);
  if (params.min_ab != null) q.set("min_ab", String(params.min_ab));
  if (params.min_ip != null) q.set("min_ip", String(params.min_ip));
  if (params.limit != null) q.set("limit", String(params.limit));
  if (params.batting_metric) q.set("batting_metric", params.batting_metric);
  if (params.pitching_metric) q.set("pitching_metric", params.pitching_metric);
  return getJson(`/api/teams/compare/leaderboards?${q}`);
}

export function fetchTeamInsights(params: {
  year: number;
  opponent?: string;
  min_ab?: number;
  top_n?: number;
}): Promise<TeamInsights> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.opponent) q.set("opponent", params.opponent);
  if (params.min_ab != null) q.set("min_ab", String(params.min_ab));
  if (params.top_n != null) q.set("top_n", String(params.top_n));
  return getJson(`/api/teams/compare/insights?${q}`);
}

export function fetchTeamCompareTrends(params: {
  opponent?: string;
  focus?: string;
}): Promise<TeamCompareTrends> {
  const q = new URLSearchParams();
  if (params.focus) q.set("focus", params.focus);
  if (params.opponent) q.set("opponent", params.opponent);
  const qs = q.toString();
  return getJson(`/api/teams/compare/trends${qs ? `?${qs}` : ""}`);
}