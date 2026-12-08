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
    SeasonListResponse,
)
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
    rows, total = batting_service.list_stats(
        db, year, sort_by=sort_by, order=order, min_ab=min_ab, limit=limit, offset=offset
    )
    return BattingStatListResponse(
        season_year=year,
        total=total,
        items=[BattingStatRead.model_validate(r) for r in rows],
    )


@router.get("/stats/{stat_id}", response_model=BattingStatRead)
def get_stat(stat_id: int, db: Session = Depends(get_db)) -> BattingStatRead:
    return BattingStatRead.model_validate(batting_service.get_stat_by_id(db, stat_id))


@router.get("/players", response_model=PlayerSearchResponse)
def search_players(
    q: str = Query(..., min_length=1, description="선수명 부분 검색"),
    year: int | None = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> PlayerSearchResponse:
    rows, total = batting_service.search_players(db, q=q, year=year, limit=limit)
    return PlayerSearchResponse(
        total=total,
        items=[BattingStatRead.model_validate(r) for r in rows],
    )


@router.get("/players/{player_name}/stats", response_model=list[BattingStatRead])
def get_player_stats(
    player_name: str,
    year: int | None = None,
    db: Session = Depends(get_db),
) -> list[BattingStatRead]:
    rows = batting_service.get_player_stats(db, player_name, year=year)
    return [BattingStatRead.model_validate(r) for r in rows]


@router.get("/players/{player_name}/trends", response_model=PlayerTrendsResponse)
def get_player_trends(
    player_name: str,
    db: Session = Depends(get_db),
) -> PlayerTrendsResponse:
    return batting_service.player_trends(db, player_name)


@router.get("/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(
    year: int,
    metric: str = Query("avg", description="순위 기준 지표"),
    min_ab: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
) -> LeaderboardResponse:
    return batting_service.leaderboard(
        db, year=year, metric=metric, min_ab=min_ab, limit=limit
    )


@router.get("/summary", response_model=BattingSummaryResponse)
def get_summary(
    year: int,
    db: Session = Depends(get_db),
) -> BattingSummaryResponse:
    return batting_service.season_summary(db, year)


@router.get("/compare", response_model=CompareResponse)
def compare_stats(
    year: int,
    players: str = Query(..., description="쉼표로 구분된 선수명 2~5명"),
    db: Session = Depends(get_db),
) -> CompareResponse:
    names = [p.strip() for p in players.split(",") if p.strip()]
    return batting_service.compare_players(db, year=year, player_names=names)