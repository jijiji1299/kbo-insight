import glossary from "@glossary";

/** 투수 약어 → stat_glossary 한글명 */
export function pitchingGlossaryName(abbr: string): string {
  const map = glossary.byAbbrPitching as Record<string, string>;
  return map[abbr] ?? abbr;
}

/** 「약어(한글명)」 형식 */
export function pitchingAbbrWithName(abbr: string): string {
  return `${abbr}(${pitchingGlossaryName(abbr)})`;
}