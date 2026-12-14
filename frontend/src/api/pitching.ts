import { getJson } from "@/api/client";
import type {
  PitchingCompareResponse,
  PitchingLeaderboardMetric,
  PitchingLeaderboardResponse,
  PitchingSeasonListResponse,
  PitchingStat,
  PitchingStatListResponse,
  PitchingSummaryResponse,
  PitchingTrendsResponse,
  PitchingSortField,
} from "@/types/pitching";

function enc(name: string): string {
  return encodeURIComponent(name);
}

export function fetchPitchingSeasons(): Promise<PitchingSeasonListResponse> {
  return getJson("/api/pitching/seasons");
}

export function fetchPitchingStats(params: {
  year: number;
  sort_by?: PitchingSortField;
  order?: "asc" | "desc";
  min_ip?: number;
  limit?: number;
  offset?: number;
}): Promise<PitchingStatListResponse> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.sort_by) q.set("sort_by", params.sort_by);
  if (params.order) q.set("order", params.order);
  if (params.min_ip != null) q.set("min_ip", String(params.min_ip));
  if (params.limit != null) q.set("limit", String(params.limit));
  if (params.offset != null) q.set("offset", String(params.offset));
  return getJson(`/api/pitching/stats?${q}`);
}

export function fetchPitchingSummary(year: number): Promise<PitchingSummaryResponse> {
  return getJson(`/api/pitching/summary?year=${year}`);
}

export function fetchPitchingPlayerStats(
  playerIdOrLabel: string | number,
  year?: number,
): Promise<PitchingStat[]> {
  const suffix = year != null ? `?year=${year}` : "";
  const id = typeof playerIdOrLabel === "number" ? String(playerIdOrLabel) : enc(playerIdOrLabel);
  return getJson(`/api/pitching/players/${id}/stats${suffix}`);
}

export function fetchPitchingTrends(
  playerIdOrLabel: string | number,
): Promise<PitchingTrendsResponse> {
  const id =
    typeof playerIdOrLabel === "number" ? String(playerIdOrLabel) : enc(playerIdOrLabel);
  return getJson(`/api/pitching/players/${id}/trends`);
}

export function fetchPitchingLeaderboard(params: {
  year: number;
  metric?: PitchingLeaderboardMetric;
  min_ip?: number;
  limit?: number;
}): Promise<PitchingLeaderboardResponse> {
  const q = new URLSearchParams({ year: String(params.year) });
  if (params.metric) q.set("metric", params.metric);
  if (params.min_ip != null) q.set("min_ip", String(params.min_ip));
  if (params.limit != null) q.set("limit", String(params.limit));
  return getJson(`/api/pitching/leaderboard?${q}`);
}

export function fetchPitchingCompare(
  year: number,
  players: string[],
): Promise<PitchingCompareResponse> {
  const q = new URLSearchParams({
    year: String(year),
    players: players.join(","),
  });
  return getJson(`/api/pitching/compare?${q}`);
}