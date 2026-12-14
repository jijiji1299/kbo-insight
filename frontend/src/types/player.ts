export interface PlayerCandidate {
  id: number;
  player_name: string;
  display_name?: string | null;
  team_name: string;
  primary_role: string;
  label: string;
}

export interface PlayerAmbiguousDetail {
  code: "player_ambiguous";
  query: string;
  message: string;
  candidates: PlayerCandidate[];
}

export function isPlayerAmbiguousDetail(value: unknown): value is PlayerAmbiguousDetail {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.code === "player_ambiguous" && Array.isArray(v.candidates);
}