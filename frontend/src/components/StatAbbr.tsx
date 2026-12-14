import glossary from "@glossary";

export type StatContext = "batting" | "pitching";

function tooltipFor(abbr: string, context: StatContext): string | undefined {
  const map =
    context === "batting" ? glossary.byAbbrBatting : glossary.byAbbrPitching;
  return map[abbr as keyof typeof map];
}

interface StatAbbrProps {
  abbr: string;
  context?: StatContext;
  className?: string;
}

/** 기록 약어 헤더 — whitelist에 있으면 한글 상세명 커스텀 툴팁 (브라우저 title 지연 없음) */
export function StatAbbr({ abbr, context = "batting", className }: StatAbbrProps) {
  const tip = tooltipFor(abbr, context);
  const classes = ["stat-abbr", className].filter(Boolean).join(" ");
  return (
    <span
      className={classes}
      data-tip={tip}
      {...(tip ? { "aria-label": tip } : {})}
    >
      {abbr}
    </span>
  );
}