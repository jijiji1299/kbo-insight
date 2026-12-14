export type Numeric = number | string | null;

export interface BattingStat {
  id: number;
  season_year: number;
  avg_rank: number | null;
  player_id: number;
  player_name: string;
  display_name?: string | null;
  team_name: string;
  avg: Numeric;
  games: number;
  pa: number;
  ab: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  hr: number;
  tb: number;
  rbi: number;
  sac: number;
  sf: number;
  xbh: number;
  go: number;
  ao: number;
  go_ao: Numeric;
  gw_rbi: number;
  bb_k: Numeric;
  pitches_per_pa: Numeric;
  isop: Numeric;
  xr: Numeric;
  gpa: Numeric;
  slg?: Numeric;
  singles?: number;
}

export interface BattingStatListResponse {
  season_year: number;
  total: number;
  items: BattingStat[];
}

export interface SeasonListResponse {
  seasons: number[];
}

export interface PlayerSearchResponse {
  total: number;
  items: BattingStat[];
}

export interface LeaderboardResponse {
  season_year: number;
  metric: string;
  items: BattingStat[];
}

export interface BattingSummaryResponse {
  season_year: number;
  team_name?: string;
  player_count: number;
  team_ab: number;
  team_hits: number;
  team_hr: number;
  team_rbi: number;
  team_tb: number;
  team_go: number;
  team_ao: number;
  team_avg: Numeric;
  team_slg?: Numeric;
  team_xr: Numeric;
}

export interface TrendPoint {
  season_year: number;
  avg: Numeric;
  hr: number;
  rbi: number;
  isop: Numeric;
  xr: Numeric;
  gpa: Numeric;
  go_ao: Numeric;
  bb_k: Numeric;
  pitches_per_pa: Numeric;
  slg: Numeric | null;
}

export interface PlayerTrendsResponse {
  player_id: number;
  player_name: string;
  display_name?: string | null;
  trends: TrendPoint[];
}

export interface CompareResponse {
  season_year: number;
  players: BattingStat[];
}

export type SortByField =
  | "avg_rank"
  | "avg"
  | "hr"
  | "rbi"
  | "hits"
  | "gpa"
  | "isop"
  | "xr"
  | "ab";

export type LeaderboardMetric = SortByField | "gw_rbi" | "bb_k" | "runs" | "tb";