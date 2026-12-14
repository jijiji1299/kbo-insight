from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import Select, func, select, union
from sqlalchemy.orm import Session, joinedload

from sqlalchemy import or_

from app.models.batting_stat import BattingStat, SAMSUNG_TEAM_NAME
from app.models.pitching_stat import PitchingStat
from app.models.player import Player
from app.schemas.batting import (
    BattingStatRead,
    BattingSummaryResponse,
    CompareResponse,
    LeaderboardResponse,
    PlayerTrendsResponse,
    PowerScatterResponse,
    SeasonListResponse,
    TrendPoint,
)
from app.services.kbo_batting_rules import kbo_qualified_pa_threshold
from app.services.player_service import get_player_or_404, resolve_player_id
from app.services.stat_read import batting_stat_read, player_display_label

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

DEFAULT_POWER_SCATTER_OPPONENT = "기아"


def _distinct_team_names(db: Session) -> set[str]:
    bat = select(BattingStat.team_name.label("team_name"))
    pit = select(PitchingStat.team_name.label("team_name"))
    combined = union(bat, pit).subquery()
    names = db.execute(select(combined.c.team_name).distinct()).scalars().all()
    return set(names)


def _team_filter(
    stmt: Select[tuple[BattingStat]],
    team_name: str,
) -> Select[tuple[BattingStat]]:
    return stmt.where(BattingStat.team_name == team_name)


def _samsung_filter(stmt: Select[tuple[BattingStat]]) -> Select[tuple[BattingStat]]:
    return _team_filter(stmt, SAMSUNG_TEAM_NAME)


def _with_player(stmt: Select[tuple[BattingStat]]) -> Select[tuple[BattingStat]]:
    return stmt.options(joinedload(BattingStat.player))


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
) -> tuple[list[BattingStatRead], int]:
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

    base = _with_player(select(BattingStat).where(*filters))

    if order == "desc":
        base = base.order_by(column.desc().nulls_last())
    else:
        base = base.order_by(column.asc().nulls_last())

    rows = db.execute(base.limit(limit).offset(offset)).unique().scalars().all()
    return [batting_stat_read(r) for r in rows], total


def get_stat_by_id(db: Session, stat_id: int) -> BattingStatRead:
    stat = db.get(BattingStat, stat_id)
    if stat is None or stat.team_name != SAMSUNG_TEAM_NAME:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="기록 없음")
    player = get_player_or_404(db, stat.player_id)
    return batting_stat_read(stat, player)


def search_players(
    db: Session,
    q: str,
    year: int | None = None,
    limit: int = 50,
) -> tuple[list[BattingStatRead], int]:
    filters = [BattingStat.team_name == SAMSUNG_TEAM_NAME, BattingStat.player_name.contains(q)]
    if year is not None:
        filters.append(BattingStat.season_year == year)
    total = db.execute(select(func.count()).where(*filters)).scalar_one()
    stmt = _with_player(select(BattingStat).where(*filters))
    rows = db.execute(
        stmt.order_by(BattingStat.season_year.desc(), BattingStat.player_name).limit(limit)
    ).unique().scalars().all()
    return [batting_stat_read(r) for r in rows], total


def get_player_stats(
    db: Session,
    player_identifier: str,
    year: int | None = None,
) -> list[BattingStatRead]:
    player_id = resolve_player_id(db, player_identifier, stat_kind="batting")
    stmt = _with_player(
        _samsung_filter(select(BattingStat).where(BattingStat.player_id == player_id))
    )
    if year is not None:
        stmt = stmt.where(BattingStat.season_year == year)

    rows = db.execute(stmt.order_by(BattingStat.season_year.desc())).unique().scalars().all()
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="선수 기록 없음")
    return [batting_stat_read(r) for r in rows]


def leaderboard(
    db: Session,
    year: int,
    metric: str = "avg",
    min_ab: int = 0,
    limit: int = 10,
    team_name: str = SAMSUNG_TEAM_NAME,
) -> LeaderboardResponse:
    column = LEADERBOARD_METRICS.get(metric)
    if column is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"지원하지 않는 metric: {metric}",
        )

    stmt = _with_player(
        _team_filter(
            select(BattingStat).where(BattingStat.season_year == year),
            team_name,
        )
    )
    if min_ab > 0:
        stmt = stmt.where(BattingStat.ab >= min_ab)

    rows = (
        db.execute(
            stmt.order_by(column.desc().nulls_last()).limit(limit)
        )
        .unique()
        .scalars()
        .all()
    )
    return LeaderboardResponse(
        season_year=year,
        metric=metric,
        items=[batting_stat_read(r) for r in rows],
    )


def season_summary(
    db: Session,
    year: int,
    team_name: str = SAMSUNG_TEAM_NAME,
) -> BattingSummaryResponse:
    stmt = _team_filter(
        select(BattingStat).where(BattingStat.season_year == year),
        team_name,
    )
    all_rows = db.execute(stmt).scalars().all()
    rows = [r for r in all_rows if r.pa > 0]
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="시즌 데이터 없음")

    team_ab = sum(r.ab for r in rows)
    team_hits = sum(r.hits for r in rows)
    team_tb = sum(r.tb for r in rows)
    team_avg: Decimal | None = None
    team_slg: Decimal | None = None
    if team_ab > 0:
        team_avg = (Decimal(team_hits) / Decimal(team_ab)).quantize(Decimal("0.001"))
        team_slg = (Decimal(team_tb) / Decimal(team_ab)).quantize(Decimal("0.001"))

    team_xr_values = [r.xr for r in rows if r.xr is not None]
    team_xr = sum(team_xr_values, Decimal(0)) if team_xr_values else None

    return BattingSummaryResponse(
        season_year=year,
        team_name=team_name,
        player_count=len(rows),
        team_ab=team_ab,
        team_hits=team_hits,
        team_hr=sum(r.hr for r in rows),
        team_rbi=sum(r.rbi for r in rows),
        team_tb=team_tb,
        team_go=sum(r.go for r in rows),
        team_ao=sum(r.ao for r in rows),
        team_avg=team_avg,
        team_slg=team_slg,
        team_xr=team_xr,
    )


def compare_players(
    db: Session,
    year: int,
    player_identifiers: list[str],
) -> CompareResponse:
    if len(player_identifiers) < 2 or len(player_identifiers) > 5:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="비교 선수는 2~5명이어야 합니다",
        )

    player_ids = [
        resolve_player_id(db, ident, stat_kind="batting") for ident in player_identifiers
    ]

    stmt = _with_player(
        select(BattingStat).where(
            BattingStat.season_year == year,
            BattingStat.player_id.in_(player_ids),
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

    best_by_id: dict[int, BattingStat] = {}
    for row in rows:
        prev = best_by_id.get(row.player_id)
        if prev is None or row.ab > prev.ab:
            best_by_id[row.player_id] = row
    rows_sorted = [best_by_id[pid] for pid in player_ids]
    return CompareResponse(
        season_year=year,
        players=[batting_stat_read(r) for r in rows_sorted],
    )


def player_trends(db: Session, player_identifier: str) -> PlayerTrendsResponse:
    player_id = resolve_player_id(db, player_identifier, stat_kind="batting")
    player = get_player_or_404(db, player_id)
    rows = get_player_stats(db, str(player_id))
    trends: list[TrendPoint] = []
    for read in sorted(rows, key=lambda r: r.season_year):
        trends.append(
            TrendPoint(
                season_year=read.season_year,
                avg=read.avg,
                hr=read.hr,
                rbi=read.rbi,
                isop=read.isop,
                xr=read.xr,
                gpa=read.gpa,
                go_ao=read.go_ao,
                bb_k=read.bb_k,
                pitches_per_pa=read.pitches_per_pa,
                slg=read.slg,
            )
        )
    return PlayerTrendsResponse(
        player_id=player.id,
        player_name=player.player_name,
        display_name=player_display_label(player),
        trends=trends,
    )


def _resolve_min_pa(
    db: Session,
    year: int,
    team_name: str,
    preset: str,
) -> int:
    if preset == "100":
        return 100
    if preset == "200":
        return 200
    if preset == "qualified":
        return kbo_qualified_pa_threshold(db, year, team_name)
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=f"지원하지 않는 min_pa_preset: {preset}",
    )


def power_scatter(
    db: Session,
    year: int,
    team_filter: str = "all",
    opponent_team: str = DEFAULT_POWER_SCATTER_OPPONENT,
    min_pa_preset: str = "100",
    search: str | None = None,
    per_team_limit: int = 20,
) -> PowerScatterResponse:
    known_teams = _distinct_team_names(db)

    if team_filter == "all":
        if opponent_team == SAMSUNG_TEAM_NAME:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="상대 구단은 기준 구단(삼성)과 달라야 합니다.",
            )
        if opponent_team not in known_teams:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"알 수 없는 상대 구단: {opponent_team}",
            )
        teams = [SAMSUNG_TEAM_NAME, opponent_team]
    elif team_filter not in known_teams:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"알 수 없는 구단: {team_filter}",
        )
    else:
        teams = [team_filter]

    if min_pa_preset not in ("100", "200", "qualified"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="min_pa_preset은 100, 200, qualified 중 하나여야 합니다.",
        )

    qualified_map: dict[str, int] = {}
    items: list[BattingStatRead] = []
    search_q = search.strip() if search else ""

    for team_name in teams:
        min_pa = _resolve_min_pa(db, year, team_name, min_pa_preset)
        if min_pa_preset == "qualified":
            qualified_map[team_name] = min_pa

        filters = [
            BattingStat.season_year == year,
            BattingStat.team_name == team_name,
            BattingStat.pa >= min_pa,
            BattingStat.isop.is_not(None),
            BattingStat.gpa.is_not(None),
        ]
        stmt = _with_player(select(BattingStat).where(*filters))
        if search_q:
            pattern = f"%{search_q}%"
            stmt = stmt.join(Player, BattingStat.player_id == Player.id).where(
                or_(
                    BattingStat.player_name.ilike(pattern),
                    Player.display_name.ilike(pattern),
                )
            )

        stmt = stmt.order_by(BattingStat.pa.desc()).limit(per_team_limit)
        rows = db.execute(stmt).unique().scalars().all()
        items.extend(batting_stat_read(r) for r in rows)

    return PowerScatterResponse(
        season_year=year,
        team_filter=team_filter,
        opponent_team=opponent_team if team_filter == "all" else None,
        min_pa_preset=min_pa_preset,
        qualified_pa_by_team=qualified_map,
        items=items,
    )