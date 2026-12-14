import glossary from "@glossary";

/** 타자 약어 → stat_glossary 한글명 */
export function battingGlossaryName(abbr: string): string {
  const map = glossary.byAbbrBatting as Record<string, string>;
  return map[abbr] ?? abbr;
}

/** 「약어(한글명)」 형식 */
export function battingAbbrWithName(abbr: string): string {
  return `${abbr}(${battingGlossaryName(abbr)})`;
}