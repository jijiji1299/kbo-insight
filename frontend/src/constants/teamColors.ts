import { CHART_COLORS } from "@/components/charts/chartTheme";

/** KBO 구단 대표색 (DB 팀명 기준) */
export const TEAM_BRAND_COLORS: Record<string, string> = {
  LG: "#C30452",
  삼성: "#074CA1",
  두산: "#1A1748",
  기아: "#EA0029",
  롯데: "#041E42",
  한화: "#FF6600",
  NC: "#315288",
  KT: "#000000",
  SSG: "#CE0E2D",
  키움: "#820024",
};

export function teamBrandColor(teamName: string): string {
  const key = teamName.trim();
  return TEAM_BRAND_COLORS[key] ?? CHART_COLORS.neutral;
}

export function compareTeamColors(
  focusTeam: string,
  opponentTeam: string,
): { focus: string; opponent: string } {
  return {
    focus: teamBrandColor(focusTeam),
    opponent: teamBrandColor(opponentTeam),
  };
}