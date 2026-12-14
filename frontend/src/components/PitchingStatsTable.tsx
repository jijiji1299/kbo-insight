import { Link } from "react-router-dom";
import { pitchingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import type { PitchingStat, PitchingSortField } from "@/types/pitching";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtRate } from "@/utils/format";

interface PitchingStatsTableProps {
  items: PitchingStat[];
  sortBy: PitchingSortField;
  order: "asc" | "desc";
  onSort: (field: PitchingSortField) => void;
}

const SORT_HEADERS: { field: PitchingSortField; label: string }[] = [
  { field: "era_rank", label: "순위" },
  { field: "era", label: "ERA" },
  { field: "ip", label: "IP" },
  { field: "so", label: "SO" },
  { field: "whip", label: "WHIP" },
  { field: "wins", label: "W" },
  { field: "saves", label: "SV" },
];

function indicator(active: boolean, order: "asc" | "desc"): string {
  if (!active) return "";
  return order === "asc" ? " ↑" : " ↓";
}

export function PitchingStatsTable({
  items,
  sortBy,
  order,
  onSort,
}: PitchingStatsTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>
              <button
                type="button"
                className="secondary"
                onClick={() => onSort("era_rank")}
                style={{ padding: "0.15rem 0.35rem", fontSize: "0.85rem" }}
              >
                순위{indicator(sortBy === "era_rank", order)}
              </button>
            </th>
            <th>선수</th>
            {SORT_HEADERS.filter((h) => h.field !== "era_rank").map(({ field, label }) => (
              <th key={field}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onSort(field)}
                  style={{ padding: "0.15rem 0.35rem", fontSize: "0.85rem" }}
                >
                  <StatAbbr abbr={label} context="pitching" />
                  {indicator(sortBy === field, order)}
                </button>
              </th>
            ))}
            <th>
              <StatAbbr abbr="G" context="pitching" />
            </th>
            <th>
              <StatAbbr abbr="HLD" context="pitching" />
            </th>
            <th>
              <StatAbbr abbr="K/9" context="pitching" />
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{row.era_rank ?? "-"}</td>
              <td>
                <Link to={pitchingPlayerPath(row)}>{playerLabel(row)}</Link>
              </td>
              <td>{fmtRate(row.era, 2)}</td>
              <td>{fmtRate(row.ip, 1)}</td>
              <td>{row.so}</td>
              <td>{fmtRate(row.whip, 2)}</td>
              <td>{row.wins}</td>
              <td>{row.saves}</td>
              <td>{row.games}</td>
              <td>{row.holds}</td>
              <td>{fmtRate(row.k9, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}