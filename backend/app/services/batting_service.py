from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models.batting_stat import BattingStat, SAMSUNG_TEAM_NAME
from app.schemas.batting import (
    BattingStatRead,
    BattingSummaryResponse,
    CompareResponse,
    LeaderboardResponse,
    PlayerTrendsResponse,
    SeasonListResponse,
    TrendPoint,
)

SORTABLE_COLUMNS: dict[str, object] = {
    "avg_rank": BattingStat.avg_rank,
    "avg": BattingStat.avg,
    "hr": BattingStat.hr,
    "rbi": BattingStat.rbi,
    "hits": BattingStat.hits,
    "ab": BattingStat.ab,
    "pa": BattingStat.pa,
    "xbh": BattingStat.xbh,
    "gw_rbi": BattingStat.gw_rbi,
    "isop": BattingStat.isop,
    "xr": BattingStat.xr,
    "gpa": BattingStat.gpa,
    "bb_k": BattingStat.bb_k,
    "pitches_per_pa": BattingStat.pitches_per_pa,
    "go": BattingStat.go,
    "ao": BattingStat.ao,
    "go_ao": BattingStat.go_ao,
    "runs": BattingStat.runs,
    "tb": BattingStat.tb,
}

LEADERBOARD_METRICS = SORTABLE_COLUMNS


def _samsung_filter(stmt: Select[tuple[BattingStat]]) -> Select[tuple[BattingStat]]:
    return stmt.where(BattingStat.team_name == SAMSUNG_TEAM_NAME)


def list_seasons(db: Session) -> SeasonListResponse:
    stmt = (
        select(BattingStat.season_year)
        .where(BattingStat.team_name == SAMSUNG_TEAM_NAME)
        .distinct()
        .order_by(BattingStat.season_year.desc())
    )
    seasons = list(db.execute(stmt).scalars().all())
    return SeasonListResponse(seasons=seasons)


def list_stats(
    db: Session,
    year: int,
    sort_by: str = "avg_rank",
    order: str = "asc",
    min_ab: int = 0,
    limit: int = 100,
    offset: int = 0,
) -> tuple[list[BattingStat], int]:
    column = SORTABLE_COLUMNS.get(sort_by)
    if column is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"지원하지 않는 sort_by: {sort_by}",
        )

    filters = [
        BattingStat.team_name == SAMSUNG_TEAM_NAME,
        BattingStat.season_year == year,
    ]
    if min_ab > 0:
        filters.append(BattingStat.ab >= min_ab)

    total = db.execute(select(func.count()).where(*filters)).scalar_one()

    base = select(BattingStat).where(*filters)

    if order == "desc":
        base = base.order_by(column.desc().nulls_last())
    else:
        base = base.order_by(column.asc().nulls_last())

    rows = db.execute(base.limit(limit).offset(offset)).scalars().all()
    return list(rows), total


def get_stat_by_id(db: Session, stat_id: int) -> BattingStat:
    stat = db.get(BattingStat, stat_id)
    if stat is None or stat.team_name != SAMSUNG_TEAM_NAME:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="기록 없음")
    return stat


def search_players(
    db: Session,
    q: str,
    year: int | None = None,
    limit: int = 50,
) -> tuple[list[BattingStat], int]:
    filters = [BattingStat.team_name == SAMSUNG_TEAM_NAME, BattingStat.player_name.contains(q)]
    if year is not None:
        filters.append(BattingStat.season_year == year)
    total = db.execute(select(func.count()).where(*filters)).scalar_one()
    stmt = select(BattingStat).where(*filters)
    rows = db.execute(
        stmt.order_by(BattingStat.season_year.desc(), BattingStat.player_name).limit(limit)
    ).scalars().all()
    return list(rows), total


def get_player_stats(
    db: Session,
    player_name: str,
    year: int | None = None,
) -> list[BattingStat]:
    stmt = _samsung_filter(
        select(BattingStat).where(BattingStat.player_name == player_name)
    )
    if year is not None:
        stmt = stmt.where(BattingStat.season_year == year)

    rows = db.execute(stmt.order_by(BattingStat.season_year.desc())).scalars().all()
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="선수 기록 없음")
    return list(rows)


def leaderboard(
    db: Session,
    year: int,
    metric: str = "avg",
    min_ab: int = 0,
    limit: int = 10,
) -> LeaderboardResponse:
    column = LEADERBOARD_METRICS.get(metric)
    if column is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"지원하지 않는 metric: {metric}",
        )

    stmt = _samsung_filter(select(BattingStat).where(BattingStat.season_year == year))
    if min_ab > 0:
        stmt = stmt.where(BattingStat.ab >= min_ab)

    rows = (
        db.execute(
            stmt.order_by(column.desc().nulls_last()).limit(limit)
        )
        .scalars()
        .all()
    )
    return LeaderboardResponse(
        season_year=year,
        metric=metric,
        items=[BattingStatRead.model_validate(r) for r in rows],
    )


def season_summary(db: Session, year: int) -> BattingSummaryResponse:
    stmt = _samsung_filter(select(BattingStat).where(BattingStat.season_year == year))
    rows = db.execute(stmt).scalars().all()
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="시즌 데이터 없음")

    team_ab = sum(r.ab for r in rows)
    team_hits = sum(r.hits for r in rows)
    team_avg: Decimal | None = None
    if team_ab > 0:
        team_avg = (Decimal(team_hits) / Decimal(team_ab)).quantize(Decimal("0.001"))

    team_xr_values = [r.xr for r in rows if r.xr is not None]
    team_xr = sum(team_xr_values, Decimal(0)) if team_xr_values else None

    return BattingSummaryResponse(
        season_year=year,
        player_count=len(rows),
        team_ab=team_ab,
        team_hits=team_hits,
        team_hr=sum(r.hr for r in rows),
        team_rbi=sum(r.rbi for r in rows),
        team_tb=sum(r.tb for r in rows),
        team_go=sum(r.go for r in rows),
        team_ao=sum(r.ao for r in rows),
        team_avg=team_avg,
        team_xr=team_xr,
    )


def compare_players(
    db: Session,
    year: int,
    player_names: list[str],
) -> CompareResponse:
    if len(player_names) < 2 or len(player_names) > 5:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="비교 선수는 2~5명이어야 합니다",
        )

    stmt = _samsung_filter(
        select(BattingStat).where(
            BattingStat.season_year == year,
            BattingStat.player_name.in_(player_names),
        )
    )
    rows = db.execute(stmt).scalars().all()
    found_names = {r.player_name for r in rows}
    missing = [n for n in player_names if n not in found_names]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"해당 시즌 기록 없음: {', '.join(missing)}",
        )

    # 동명이인은 시즌 내 타수(AB)가 가장 많은 행을 비교 대상으로 사용
    order = {name: idx for idx, name in enumerate(player_names)}
    best_by_name: dict[str, BattingStat] = {}
    for row in rows:
        prev = best_by_name.get(row.player_name)
        if prev is None or row.ab > prev.ab:
            best_by_name[row.player_name] = row
    rows_sorted = [best_by_name[name] for name in player_names]
    return CompareResponse(
        season_year=year,
        players=[BattingStatRead.model_validate(r) for r in rows_sorted],
    )


def player_trends(db: Session, player_name: str) -> PlayerTrendsResponse:
    rows = get_player_stats(db, player_name)
    trends: list[TrendPoint] = []
    for row in sorted(rows, key=lambda r: r.season_year):
        read = BattingStatRead.model_validate(row)
        trends.append(
            TrendPoint(
                season_year=row.season_year,
                avg=row.avg,
                hr=row.hr,
                rbi=row.rbi,
                isop=row.isop,
                xr=row.xr,
                gpa=row.gpa,
                go_ao=row.go_ao,
                bb_k=row.bb_k,
                pitches_per_pa=row.pitches_per_pa,
                slg=read.slg,
            )
        )
    return PlayerTrendsResponse(player_name=player_name, trends=trends)