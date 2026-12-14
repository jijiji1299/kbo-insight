from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.batting import (
    BattingStatListResponse,
    BattingStatRead,
    BattingSummaryResponse,
    CompareResponse,
    LeaderboardResponse,
    PlayerSearchResponse,
    PlayerTrendsResponse,
    PowerScatterResponse,
    SeasonListResponse,
)
from app.models.batting_stat import SAMSUNG_TEAM_NAME
from app.services import batting_service

router = APIRouter(prefix="/api/batting", tags=["batting"])


@router.get("/seasons", response_model=SeasonListResponse)
def get_seasons(db: Session = Depends(get_db)) -> SeasonListResponse:
    return batting_service.list_seasons(db)


@router.get("/stats", response_model=BattingStatListResponse)
def get_stats(
    year: int = Query(..., description="시즌 연도"),
    sort_by: str = Query("avg_rank", description="정렬 컬럼"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    min_ab: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> BattingStatListResponse:
    items, total = batting_service.list_stats(
        db, year, sort_by=sort_by, order=order, min_ab=min_ab, limit=limit, offset=offset
    )
    return BattingStatListResponse(
        season_year=year,
        total=total,
        items=items,
    )


@router.get("/stats/{stat_id}", response_model=BattingStatRead)
def get_stat(stat_id: int, db: Session = Depends(get_db)) -> BattingStatRead:
    return batting_service.get_stat_by_id(db, stat_id)


@router.get("/players", response_model=PlayerSearchResponse)
def search_players(
    q: str = Query(..., min_length=1, description="선수명 부분 검색"),
    year: int | None = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> PlayerSearchResponse:
    items, total = batting_service.search_players(db, q=q, year=year, limit=limit)
    return PlayerSearchResponse(
        total=total,
        items=items,
    )


@router.get("/players/{player_identifier}/stats", response_model=list[BattingStatRead])
def get_player_stats(
    player_identifier: str,
    year: int | None = None,
    db: Session = Depends(get_db),
) -> list[BattingStatRead]:
    return batting_service.get_player_stats(db, player_identifier, year=year)


@router.get("/players/{player_identifier}/trends", response_model=PlayerTrendsResponse)
def get_player_trends(
    player_identifier: str,
    db: Session = Depends(get_db),
) -> PlayerTrendsResponse:
    return batting_service.player_trends(db, player_identifier)


@router.get("/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(
    year: int,
    metric: str = Query("avg", description="순위 기준 지표"),
    min_ab: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=50),
    team: str = Query(SAMSUNG_TEAM_NAME, description="팀명"),
    db: Session = Depends(get_db),
) -> LeaderboardResponse:
    return batting_service.leaderboard(
        db,
        year=year,
        metric=metric,
        min_ab=min_ab,
        limit=limit,
        team_name=team,
    )


@router.get("/summary", response_model=BattingSummaryResponse)
def get_summary(
    year: int,
    team: str = Query(SAMSUNG_TEAM_NAME, description="팀명"),
    db: Session = Depends(get_db),
) -> BattingSummaryResponse:
    return batting_service.season_summary(db, year, team_name=team)


@router.get("/compare", response_model=CompareResponse)
def compare_stats(
    year: int,
    players: str = Query(..., description="쉼표로 구분된 선수명 2~5명"),
    db: Session = Depends(get_db),
) -> CompareResponse:
    names = [p.strip() for p in players.split(",") if p.strip()]
    return batting_service.compare_players(db, year=year, player_identifiers=names)


@router.get("/power-scatter", response_model=PowerScatterResponse)
def get_power_scatter(
    year: int = Query(..., description="시즌 연도"),
    team: str = Query("all", description="all | {구단명}"),
    opponent: str = Query(
        "기아",
        description="team=all 일 때 상대 구단 (기준=삼성)",
    ),
    min_pa_preset: str = Query(
        "100",
        pattern="^(100|200|qualified)$",
        description="최소 타석: 100, 200, qualified(팀경기×3.1)",
    ),
    q: str | None = Query(None, min_length=1, description="선수명 검색"),
    per_team_limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> PowerScatterResponse:
    return batting_service.power_scatter(
        db,
        year=year,
        team_filter=team,
        opponent_team=opponent,
        min_pa_preset=min_pa_preset,
        search=q,
        per_team_limit=per_team_limit,
    )