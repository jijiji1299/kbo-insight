import { Link } from "react-router-dom";
import { battingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import type { BattingStat, SortByField } from "@/types/batting";
import { StatAbbr } from "@/components/StatAbbr";
import { fmtAvg, fmtRate } from "@/utils/format";

interface StatsTableProps {
  items: BattingStat[];
  showAdvanced?: boolean;
  sortBy: SortByField;
  order: "asc" | "desc";
  onSort: (field: SortByField) => void;
}

const SORT_HEADERS: { field: SortByField; label: string }[] = [
  { field: "avg_rank", label: "순위" },
  { field: "avg", label: "AVG" },
  { field: "ab", label: "AB" },
  { field: "hits", label: "H" },
  { field: "hr", label: "HR" },
  { field: "rbi", label: "RBI" },
  { field: "gpa", label: "GPA" },
];

function sortIndicator(active: boolean, order: "asc" | "desc"): string {
  if (!active) return "";
  return order === "asc" ? " ↑" : " ↓";
}

export function StatsTable({
  items,
  showAdvanced,
  sortBy,
  order,
  onSort,
}: StatsTableProps) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>
              <button
                type="button"
                className="secondary"
                onClick={() => onSort("avg_rank")}
                style={{ padding: "0.15rem 0.35rem", fontSize: "0.85rem" }}
              >
                순위{sortIndicator(sortBy === "avg_rank", order)}
              </button>
            </th>
            <th>선수</th>
            {SORT_HEADERS.filter((h) => h.field !== "avg_rank").map(({ field, label }) => (
              <th key={field}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => onSort(field)}
                  style={{ padding: "0.15rem 0.35rem", fontSize: "0.85rem" }}
                >
                  <StatAbbr abbr={label} />
                  {sortIndicator(sortBy === field, order)}
                </button>
              </th>
            ))}
            <th>
              <StatAbbr abbr="G" />
            </th>
            {showAdvanced && (
              <>
                <th>
                  <StatAbbr abbr="ISOP" />
                </th>
                <th>
                  <StatAbbr abbr="XR" />
                </th>
                <th>
                  <StatAbbr abbr="BB/K" />
                </th>
                <th>
                  <StatAbbr abbr="GO/AO" />
                </th>
                <th>
                  <StatAbbr abbr="SLG" />
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{row.avg_rank ?? "-"}</td>
              <td>
                <Link to={battingPlayerPath(row)}>{playerLabel(row)}</Link>
              </td>
              <td>{fmtAvg(row.avg)}</td>
              <td>{row.ab}</td>
              <td>{row.hits}</td>
              <td>{row.hr}</td>
              <td>{row.rbi}</td>
              <td>{fmtRate(row.gpa)}</td>
              <td>{row.games}</td>
              {showAdvanced && (
                <>
                  <td>{fmtRate(row.isop)}</td>
                  <td>{fmtRate(row.xr, 1)}</td>
                  <td>{fmtRate(row.bb_k, 2)}</td>
                  <td>{fmtRate(row.go_ao, 2)}</td>
                  <td>{fmtRate(row.slg)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}