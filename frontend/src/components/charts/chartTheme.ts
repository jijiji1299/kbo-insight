export const CHART_COLORS = {
  primary: "#0747a6",
  secondary: "#c62828",
  tertiary: "#2e7d32",
  neutral: "#5c6b7a",
} as const;

/** Up to 5 compare players — distinct, readable on light background */
export const COMPARE_PLAYER_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.tertiary,
  "#6a1b9a",
  "#ef6c00",
] as const;