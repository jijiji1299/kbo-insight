export type Numeric = number | string | null;

export interface PitchingStat {
  id: number;
  season_year: number;
  era_rank: number | null;
  player_id: number;
  player_name: string;
  display_name?: string | null;
  team_name: string;
  era: Numeric;
  games: number;
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  wpct: Numeric;
  ip: Numeric;
  hits_allowed: number;
  hr_allowed: number;
  bb: number;
  hbp: number;
  so: number;
  runs_allowed: number;
  er: number;
  whip: Numeric;
  gs: number;
  wgs: number;
  wgr: number;
  gf: number;
  svo: number;
  ts: number;
  gdp: number;
  go: number;
  ao: number;
  go_ao: Numeric;
  k9?: Numeric;
  bb9?: Numeric;
  k_bb?: Numeric;
}

export interface PitchingStatListResponse {
  season_year: number;
  total: number;
  items: PitchingStat[];
}

export interface PitchingSeasonListResponse {
  seasons: number[];
}

export interface PitchingLeaderboardResponse {
  season_year: number;
  metric: string;
  items: PitchingStat[];
}

export interface PitchingSummaryResponse {
  season_year: number;
  player_count: number;
  team_ip: Numeric;
  team_so: number;
  team_er: number;
  team_hr: number;
  team_era: Numeric;
  team_whip: Numeric;
}

export interface PitchingTrendPoint {
  season_year: number;
  era: Numeric;
  whip: Numeric;
  so: number;
  ip: Numeric;
  saves: number;
  holds: number;
  k9: Numeric | null;
  bb9: Numeric | null;
}

export interface PitchingTrendsResponse {
  player_id: number;
  player_name: string;
  display_name?: string | null;
  trends: PitchingTrendPoint[];
}

export interface PitchingCompareResponse {
  season_year: number;
  players: PitchingStat[];
}

export type PitchingSortField =
  | "era_rank"
  | "era"
  | "whip"
  | "so"
  | "ip"
  | "wins"
  | "saves"
  | "holds"
  | "k9";

export type PitchingLeaderboardMetric = PitchingSortField | "wins" | "bb" | "er";