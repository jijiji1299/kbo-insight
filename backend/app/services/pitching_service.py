from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import Select, cast, func, select
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.types import Numeric

from app.models.batting_stat import SAMSUNG_TEAM_NAME
from app.models.pitching_stat import PitchingStat
from app.schemas.pitching import (
    PitchingCompareResponse,
    PitchingLeaderboardResponse,
    PitchingSeasonListResponse,
    PitchingStatRead,
    PitchingSummaryResponse,
    PitchingTrendPoint,
    PitchingTrendsResponse,
)
from app.services.player_service import get_player_or_404, resolve_player_id
from app.services.stat_read import pitching_stat_read, player_display_label

LOWER_IS_BETTER = frozenset({"era", "whip", "era_rank", "bb9"})

SORTABLE_COLUMNS: dict[str, object] = {
    "era_rank": PitchingStat.era_rank,
    "era": PitchingStat.era,
    "whip": PitchingStat.whip,
    "so": PitchingStat.so,
    "ip": PitchingStat.ip,
    "wins": PitchingStat.wins,
    "saves": PitchingStat.saves,
    "holds": PitchingStat.holds,
    "games": PitchingStat.games,
    "bb": PitchingStat.bb,
    "er": PitchingStat.er,
    "gs": PitchingStat.gs,
    "k9": cast(PitchingStat.so * 9 / func.nullif(PitchingStat.ip, 0), Numeric(8, 2)),
}


def _team_filter(
    stmt: Select[tuple[PitchingStat]],
    team_name: str,
) -> Select[tuple[PitchingStat]]:
    return stmt.where(PitchingStat.team_name == team_name)


def _samsung_filter(stmt: Select[tuple[PitchingStat]]) -> Select[tuple[PitchingStat]]:
    return _team_filter(stmt, SAMSUNG_TEAM_NAME)


def _with_player(stmt: Select[tuple[PitchingStat]]) -> Select[tuple[PitchingStat]]:
    return stmt.options(joinedload(PitchingStat.player))


def list_seasons(db: Session) -> PitchingSeasonListResponse:
    stmt = (
        select(PitchingStat.season_year)
        .where(PitchingStat.team_name == SAMSUNG_TEAM_NAME)
        .distinct()
        .order_by(PitchingStat.season_year.desc())
    )
    return PitchingSeasonListResponse(seasons=list(db.execute(stmt).scalars().all()))


def list_stats(
    db: Session,
    year: int,
    sort_by: str = "era_rank",
    order: str | None = None,
    min_ip: float = 0,
    limit: int = 100,
    offset: int = 0,
) -> tuple[list[PitchingStatRead], int]:
    column = SORTABLE_COLUMNS.get(sort_by)
    if column is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"지원하지 않는 sort_by: {sort_by}",
        )

    filters = [
        PitchingStat.team_name == SAMSUNG_TEAM_NAME,
        PitchingStat.season_year == year,
    ]
    if min_ip > 0:
        filters.append(PitchingStat.ip >= min_ip)

    total = db.execute(select(func.count()).where(*filters)).scalar_one()
    stmt = _with_player(select(PitchingStat).where(*filters))

    if order is None:
        order = "asc" if sort_by in LOWER_IS_BETTER else "desc"

    if order == "desc":
        stmt = stmt.order_by(column.desc().nulls_last())
    else:
        stmt = stmt.order_by(column.asc().nulls_last())

    rows = db.execute(stmt.limit(limit).offset(offset)).unique().scalars().all()
    return [pitching_stat_read(r) for r in rows], total


def get_stat_by_id(db: Session, stat_id: int) -> PitchingStatRead:
    stat = db.get(PitchingStat, stat_id)
    if stat is None or stat.team_name != SAMSUNG_TEAM_NAME:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="기록 없음")
    player = get_player_or_404(db, stat.player_id)
    return pitching_stat_read(stat, player)


def get_player_stats(
    db: Session,
    player_identifier: str,
    year: int | None = None,
) -> list[PitchingStatRead]:
    player_id = resolve_player_id(db, player_identifier, stat_kind="pitching")
    stmt = _with_player(
        _samsung_filter(select(PitchingStat).where(PitchingStat.player_id == player_id))
    )
    if year is not None:
        stmt = stmt.where(PitchingStat.season_year == year)
    rows = db.execute(stmt.order_by(PitchingStat.season_year.desc())).unique().scalars().all()
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="선수 기록 없음")
    return [pitching_stat_read(r) for r in rows]


def leaderboard(
    db: Session,
    year: int,
    metric: str = "era",
    min_ip: float = 0,
    limit: int = 10,
    team_name: str = SAMSUNG_TEAM_NAME,
) -> PitchingLeaderboardResponse:
    column = SORTABLE_COLUMNS.get(metric)
    if column is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"지원하지 않는 metric: {metric}",
        )

    stmt = _with_player(
        _team_filter(
            select(PitchingStat).where(PitchingStat.season_year == year),
            team_name,
        )
    )
    if min_ip > 0:
        stmt = stmt.where(PitchingStat.ip >= min_ip)

    if metric in LOWER_IS_BETTER:
        stmt = stmt.order_by(column.asc().nulls_last())
    else:
        stmt = stmt.order_by(column.desc().nulls_last())

    rows = db.execute(stmt.limit(limit)).unique().scalars().all()
    return PitchingLeaderboardResponse(
        season_year=year,
        metric=metric,
        items=[pitching_stat_read(r) for r in rows],
    )


def season_summary(
    db: Session,
    year: int,
    team_name: str = SAMSUNG_TEAM_NAME,
) -> PitchingSummaryResponse:
    stmt = _team_filter(
        select(PitchingStat).where(PitchingStat.season_year == year),
        team_name,
    )
    rows = db.execute(stmt).scalars().all()
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="시즌 데이터 없음")

    ip_vals = [r.ip for r in rows if r.ip is not None and r.ip > 0]
    team_ip = sum(ip_vals, Decimal(0)) if ip_vals else None
    team_so = sum(r.so for r in rows)
    team_er = sum(r.er for r in rows)
    team_h = sum(r.hits_allowed for r in rows)
    team_bb = sum(r.bb for r in rows)

    team_era: Decimal | None = None
    team_whip: Decimal | None = None
    if team_ip and team_ip > 0:
        team_era = (Decimal(team_er) / team_ip * 9).quantize(Decimal("0.01"))
        team_whip = (Decimal(team_h + team_bb) / team_ip).quantize(Decimal("0.02"))

    return PitchingSummaryResponse(
        season_year=year,
        team_name=team_name,
        player_count=len(rows),
        team_ip=team_ip,
        team_so=team_so,
        team_er=team_er,
        team_hr=sum(r.hr_allowed for r in rows),
        team_era=team_era,
        team_whip=team_whip,
    )


def compare_players(
    db: Session,
    year: int,
    player_identifiers: list[str],
) -> PitchingCompareResponse:
    if len(player_identifiers) < 2 or len(player_identifiers) > 5:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="비교 선수는 2~5명이어야 합니다",
        )

    player_ids = [
        resolve_player_id(db, ident, stat_kind="pitching") for ident in player_identifiers
    ]

    stmt = _with_player(
        select(PitchingStat).where(
            PitchingStat.season_year == year,
            PitchingStat.player_id.in_(player_ids),
        )
    )
    rows = db.execute(stmt).unique().scalars().all()
    found_ids = {r.player_id for r in rows}
    missing = [
        ident
        for ident, pid in zip(player_identifiers, player_ids, strict=True)
        if pid not in found_ids
    ]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"해당 시즌 기록 없음: {', '.join(missing)}",
        )

    best_by_id: dict[int, PitchingStat] = {}
    for row in rows:
        prev = best_by_id.get(row.player_id)
        ip = row.ip or Decimal(0)
        prev_ip = (prev.ip or Decimal(0)) if prev else Decimal(0)
        if prev is None or ip > prev_ip:
            best_by_id[row.player_id] = row

    rows_sorted = [best_by_id[pid] for pid in player_ids]
    return PitchingCompareResponse(
        season_year=year,
        players=[pitching_stat_read(r) for r in rows_sorted],
    )


def player_trends(db: Session, player_identifier: str) -> PitchingTrendsResponse:
    player_id = resolve_player_id(db, player_identifier, stat_kind="pitching")
    player = get_player_or_404(db, player_id)
    rows = get_player_stats(db, str(player_id))
    trends: list[PitchingTrendPoint] = []
    for read in sorted(rows, key=lambda r: r.season_year):
        trends.append(
            PitchingTrendPoint(
                season_year=read.season_year,
                era=read.era,
                whip=read.whip,
                so=read.so,
                ip=read.ip,
                saves=read.saves,
                holds=read.holds,
                k9=read.k9,
                bb9=read.bb9,
            )
        )
    return PitchingTrendsResponse(
        player_id=player.id,
        player_name=player.player_name,
        display_name=player_display_label(player),
        trends=trends,
    )