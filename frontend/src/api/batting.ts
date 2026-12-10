import { getJson } from "@/api/client";
import type {
  BattingStat,
  BattingStatListResponse,
  BattingSummaryResponse,
  CompareResponse,
  LeaderboardMetric,
  LeaderboardResponse,
  PlayerSearchResponse,
  PlayerTrendsResponse,
  SeasonListResponse,
  SortByField,
} from "@/types/batting";

function enc(name: string): string {
  return encodeURIComponent(name);
}

export function fetchSeasons(): Promise<SeasonListResponse> {
  return getJson("/api/batting/seasons");
}

export function fetchStats(params: {
  year: number;
  sort_by?: SortByField;
  order?: "asc" | "desc";
  min_ab?: number;
  limit?: number;
  offset?: number;
}): Promise<BattingStatListResponse> {
  const q = new URLSearchParams();
  q.set("year", String(params.year));
  if (params.sort_by) q.set("sort_by", params.sort_by);
  if (params.order) q.set("order", params.order);
  if (params.min_ab != null) q.set("min_ab", String(params.min_ab));
  if (params.limit != null) q.set("limit", String(params.limit));
  if (params.offset != null) q.set("offset", String(params.offset));
  return getJson(`/api/batting/stats?${q}`);
}

export function fetchSummary(year: number): Promise<BattingSummaryResponse> {
  return getJson(`/api/batting/summary?year=${year}`);
}

export function searchPlayers(
  query: string,
  year?: number,
): Promise<PlayerSearchResponse> {
  const q = new URLSearchParams({ q: query });
  if (year != null) q.set("year", String(year));
  return getJson(`/api/batting/players?${q}`);
}

export function fetchPlayerStats(
  playerName: string,
  year?: number,
): Promise<BattingStat[]> {
  const suffix = year != null ? `?year=${year}` : "";
  return getJson(`/api/batting/players/${enc(playerName)}/stats${suffix}`);
}

export function fetchPlayerTrends(
  playerName: string,
): Promise<PlayerTrendsResponse> {
  return getJson(`/api/batting/players/${enc(playerName)}/trends`);
}

export function fetchLeaderboard(params: {
  year: number;
  metric?: LeaderboardMetric;
  min_ab?: number;
  limit?: number;
}): Promise<LeaderboardResponse> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.metric) q.set("metric", params.metric);
  if (params.min_ab != null) q.set("min_ab", String(params.min_ab));
  if (params.limit != null) q.set("limit", String(params.limit));
  return getJson(`/api/batting/leaderboard?${q}`);
}

export function fetchCompare(
  year: number,
  players: string[],
): Promise<CompareResponse> {
  const q = new URLSearchParams({
    year: String(year),
    players: players.join(","),
  });
  return getJson(`/api/batting/compare?${q}`);
}