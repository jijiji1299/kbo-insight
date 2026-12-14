import { useMemo, useState } from "react";
import {
  fetchPitchingSeasons,
  fetchPitchingStats,
  fetchPitchingSummary,
} from "@/api/pitching";
import { PitchingStatsTable } from "@/components/PitchingStatsTable";
import { PlayerSearch } from "@/components/PlayerSearch";
import { SeasonSelect } from "@/components/SeasonSelect";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { PitchingSortField } from "@/types/pitching";
import { fmtRate } from "@/utils/format";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

const LOWER_BETTER = new Set<PitchingSortField>(["era_rank", "era", "whip"]);

export function SeasonPitchingPage() {
  const seasonsState = useAsyncData(fetchPitchingSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;

  const [sortBy, setSortBy] = useState<PitchingSortField>("era_rank");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [minIp, setMinIp] = useState(0);
  const [page, setPage] = useState(0);
  const limit = 50;

  const statsState = useAsyncData(
    () =>
      fetchPitchingStats({
        year: activeYear,
        sort_by: sortBy,
        order,
        min_ip: minIp,
        limit,
        offset: page * limit,
      }),
    [activeYear, sortBy, order, minIp, page],
  );

  const summaryState = useAsyncData(() => fetchPitchingSummary(activeYear), [activeYear]);

  const onSort = (field: PitchingSortField) => {
    if (sortBy === field) {
      setOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setOrder(LOWER_BETTER.has(field) ? "asc" : "desc");
    }
    setPage(0);
  };

  const totalPages = useMemo(() => {
    const total = statsState.data?.total ?? 0;
    return Math.max(1, Math.ceil(total / limit));
  }, [statsState.data?.total]);

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;

  return (
    <>
      <h2 className="page-title">시즌 투수 기록</h2>
      <p className="muted">
        시즌별 투수 기록 목록입니다. {pitchingAbbrWithName("IP")} 필터와 헤더 정렬로 순위를
        바꿀 수 있습니다.
      </p>
      <PlayerSearch playersBasePath="/pitching/players" />
      <div className="toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={(y) => { setYear(y); setPage(0); }} />
        <label>
          최소 IP
          <input
            type="number"
            min={0}
            step={0.1}
            value={minIp}
            onChange={(e) => { setMinIp(Number(e.target.value)); setPage(0); }}
          />
        </label>
      </div>

      {summaryState.data && (
        <div className="cards">
          <div className="card">
            <div className="card__label">팀 ERA</div>
            <div className="card__value">{fmtRate(summaryState.data.team_era, 2)}</div>
          </div>
          <div className="card">
            <div className="card__label">팀 WHIP</div>
            <div className="card__value">{fmtRate(summaryState.data.team_whip, 2)}</div>
          </div>
          <div className="card">
            <div className="card__label">탈삼진</div>
            <div className="card__value">{summaryState.data.team_so}</div>
          </div>
          <div className="card">
            <div className="card__label">이닝</div>
            <div className="card__value">{fmtRate(summaryState.data.team_ip, 1)}</div>
          </div>
        </div>
      )}

      {statsState.loading && <LoadingState />}
      {statsState.error && <ErrorState message={statsState.error} />}
      {statsState.data && statsState.data.items.length > 0 && (
        <>
          <PitchingStatsTable
            items={statsState.data.items}
            sortBy={sortBy}
            order={order}
            onSort={onSort}
          />
          <div className="toolbar">
            <span>
              {page + 1} / {totalPages} (총 {statsState.data.total}명)
            </span>
            <button type="button" className="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              이전
            </button>
            <button
              type="button"
              className="secondary"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              다음
            </button>
          </div>
        </>
      )}
      {statsState.data?.items.length === 0 && <EmptyState />}
    </>
  );
}