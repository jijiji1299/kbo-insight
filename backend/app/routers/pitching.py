from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.pitching import (
    PitchingCompareResponse,
    PitchingLeaderboardResponse,
    PitchingSeasonListResponse,
    PitchingStatListResponse,
    PitchingStatRead,
    PitchingSummaryResponse,
    PitchingTrendsResponse,
)
from app.services import pitching_service

router = APIRouter(prefix="/api/pitching", tags=["pitching"])


@router.get("/seasons", response_model=PitchingSeasonListResponse)
def get_seasons(db: Session = Depends(get_db)) -> PitchingSeasonListResponse:
    return pitching_service.list_seasons(db)


@router.get("/stats", response_model=PitchingStatListResponse)
def get_stats(
    year: int,
    sort_by: str = Query("era_rank"),
    order: str | None = Query(None, pattern="^(asc|desc)$"),
    min_ip: float = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> PitchingStatListResponse:
    rows, total = pitching_service.list_stats(
        db, year, sort_by=sort_by, order=order, min_ip=min_ip, limit=limit, offset=offset
    )
    return PitchingStatListResponse(
        season_year=year,
        total=total,
        items=[PitchingStatRead.model_validate(r) for r in rows],
    )


@router.get("/stats/{stat_id}", response_model=PitchingStatRead)
def get_stat(stat_id: int, db: Session = Depends(get_db)) -> PitchingStatRead:
    return PitchingStatRead.model_validate(pitching_service.get_stat_by_id(db, stat_id))


@router.get("/players/{player_name}/stats", response_model=list[PitchingStatRead])
def get_player_stats(
    player_name: str,
    year: int | None = None,
    db: Session = Depends(get_db),
) -> list[PitchingStatRead]:
    rows = pitching_service.get_player_stats(db, player_name, year=year)
    return [PitchingStatRead.model_validate(r) for r in rows]


@router.get("/players/{player_name}/trends", response_model=PitchingTrendsResponse)
def get_player_trends(
    player_name: str,
    db: Session = Depends(get_db),
) -> PitchingTrendsResponse:
    return pitching_service.player_trends(db, player_name)


@router.get("/leaderboard", response_model=PitchingLeaderboardResponse)
def get_leaderboard(
    year: int,
    metric: str = Query("era"),
    min_ip: float = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
) -> PitchingLeaderboardResponse:
    return pitching_service.leaderboard(
        db, year=year, metric=metric, min_ip=min_ip, limit=limit
    )


@router.get("/summary", response_model=PitchingSummaryResponse)
def get_summary(year: int, db: Session = Depends(get_db)) -> PitchingSummaryResponse:
    return pitching_service.season_summary(db, year)


@router.get("/compare", response_model=PitchingCompareResponse)
def compare_stats(
    year: int,
    players: str = Query(..., description="쉼표 구분 선수명 2~5명"),
    db: Session = Depends(get_db),
) -> PitchingCompareResponse:
    names = [p.strip() for p in players.split(",") if p.strip()]
    return pitching_service.compare_players(db, year=year, player_names=names)