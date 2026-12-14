import { useMemo, useState } from "react";
import { fetchSeasons, fetchStats, fetchSummary } from "@/api/batting";
import { PlayerSearch } from "@/components/PlayerSearch";
import { SeasonSelect } from "@/components/SeasonSelect";
import { StatsTable } from "@/components/StatsTable";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { useAsyncData } from "@/hooks/useAsyncData";
import type { SortByField } from "@/types/batting";
import { fmtAvg, fmtRate } from "@/utils/format";
import { battingAbbrWithName } from "@/utils/battingGlossary";

export function SeasonStatsPage() {
  const seasonsState = useAsyncData(fetchSeasons, []);
  const seasons = seasonsState.data?.seasons ?? [];
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year ?? seasons[0] ?? 2025;

  const [sortBy, setSortBy] = useState<SortByField>("avg_rank");
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const [minAb, setMinAb] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [page, setPage] = useState(0);
  const limit = 50;

  const statsState = useAsyncData(
    () =>
      fetchStats({
        year: activeYear,
        sort_by: sortBy,
        order,
        min_ab: minAb,
        limit,
        offset: page * limit,
      }),
    [activeYear, sortBy, order, minAb, page],
  );

  const summaryState = useAsyncData(() => fetchSummary(activeYear), [activeYear]);

  const onSort = (field: SortByField) => {
    if (sortBy === field) {
      setOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setOrder(field === "avg_rank" ? "asc" : "desc");
    }
    setPage(0);
  };

  const totalPages = useMemo(() => {
    const total = statsState.data?.total ?? 0;
    return Math.max(1, Math.ceil(total / limit));
  }, [statsState.data?.total]);

  if (seasonsState.loading) return <LoadingState />;
  if (seasonsState.error) return <ErrorState message={seasonsState.error} />;
  if (!seasons.length) return <EmptyState message="시즌 데이터 없음" />;

  return (
    <>
      <h2 className="page-title">시즌 타자 기록</h2>
      <p className="muted">
        시즌별 타자 기록 목록입니다. {battingAbbrWithName("AB")} 필터·헤더 정렬·심화 지표로
        표시 내용을 바꿀 수 있습니다.
      </p>
      <PlayerSearch />
      <div className="toolbar">
        <SeasonSelect seasons={seasons} value={activeYear} onChange={(y) => { setYear(y); setPage(0); }} />
        <label>
          최소 AB
          <input
            type="number"
            min={0}
            value={minAb}
            onChange={(e) => { setMinAb(Number(e.target.value)); setPage(0); }}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={showAdvanced}
            onChange={(e) => setShowAdvanced(e.target.checked)}
          />
          심화 지표
        </label>
      </div>

      {summaryState.data && (
        <div className="cards">
          <div className="card">
            <div className="card__label">팀 타율</div>
            <div className="card__value">{fmtAvg(summaryState.data.team_avg)}</div>
          </div>
          <div className="card">
            <div className="card__label">홈런</div>
            <div className="card__value">{summaryState.data.team_hr}</div>
          </div>
          <div className="card">
            <div className="card__label">타점</div>
            <div className="card__value">{summaryState.data.team_rbi}</div>
          </div>
          <div className="card">
            <div className="card__label">XR 합</div>
            <div className="card__value">{fmtRate(summaryState.data.team_xr, 1)}</div>
          </div>
          <div className="card">
            <div className="card__label">등록 선수</div>
            <div className="card__value">{summaryState.data.player_count}</div>
          </div>
        </div>
      )}

      {statsState.loading && <LoadingState />}
      {statsState.error && <ErrorState message={statsState.error} />}
      {statsState.data && statsState.data.items.length === 0 && <EmptyState />}
      {statsState.data && statsState.data.items.length > 0 && (
        <>
          <StatsTable
            items={statsState.data.items}
            showAdvanced={showAdvanced}
            sortBy={sortBy}
            order={order}
            onSort={onSort}
          />
          <div className="toolbar">
            <span>
              {page + 1} / {totalPages} (총 {statsState.data.total}명)
            </span>
            <button
              type="button"
              className="secondary"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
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
    </>
  );
}