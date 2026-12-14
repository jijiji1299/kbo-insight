export type PlayerLabelRow = {
  player_id: number;
  player_name: string;
  display_name?: string | null;
};

export function playerLabel(row: PlayerLabelRow): string {
  const d = row.display_name?.trim();
  return d || row.player_name;
}

export function battingPlayerPath(row: PlayerLabelRow): string {
  return `/batting/players/${row.player_id}`;
}

export function pitchingPlayerPath(row: PlayerLabelRow): string {
  return `/pitching/players/${row.player_id}`;
}