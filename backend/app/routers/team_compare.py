from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.batting_stat import SAMSUNG_TEAM_NAME
from app.schemas.team_compare import (
    TeamCompareLeaderboardsResponse,
    TeamCompareOverviewResponse,
    TeamCompareTrendsResponse,
    TeamInsightsResponse,
    TeamListResponse,
)
from app.services import team_compare_service

router = APIRouter(prefix="/api/teams", tags=["teams"])


@router.get("", response_model=TeamListResponse)
def get_teams(db: Session = Depends(get_db)) -> TeamListResponse:
    return team_compare_service.list_teams(db)


@router.get("/compare/overview", response_model=TeamCompareOverviewResponse)
def get_compare_overview(
    year: int = Query(..., description="시즌 연도"),
    focus: str = Query(SAMSUNG_TEAM_NAME, description="기준 구단"),
    opponent: str = Query("기아", description="비교 구단"),
    db: Session = Depends(get_db),
) -> TeamCompareOverviewResponse:
    return team_compare_service.compare_overview(db, year, focus, opponent)


@router.get("/compare/leaderboards", response_model=TeamCompareLeaderboardsResponse)
def get_compare_leaderboards(
    year: int,
    batting_metric: str = Query("gpa"),
    pitching_metric: str = Query("era"),
    min_ab: int = Query(100, ge=0),
    min_ip: float = Query(20, ge=0),
    limit: int = Query(15, ge=1, le=50),
    focus: str = Query(SAMSUNG_TEAM_NAME),
    opponent: str = Query("기아"),
    db: Session = Depends(get_db),
) -> TeamCompareLeaderboardsResponse:
    return team_compare_service.compare_leaderboards(
        db,
        year,
        focus_team=focus,
        opponent_team=opponent,
        batting_metric=batting_metric,
        pitching_metric=pitching_metric,
        min_ab=min_ab,
        min_ip=min_ip,
        limit=limit,
    )


@router.get("/compare/trends", response_model=TeamCompareTrendsResponse)
def get_compare_trends(
    focus: str = Query(SAMSUNG_TEAM_NAME),
    opponent: str = Query("기아"),
    db: Session = Depends(get_db),
) -> TeamCompareTrendsResponse:
    return team_compare_service.compare_trends(
        db,
        focus_team=focus,
        opponent_team=opponent,
    )


@router.get("/compare/insights", response_model=TeamInsightsResponse)
def get_compare_insights(
    year: int,
    min_ab: int = Query(100, ge=0),
    min_ip: float = Query(20, ge=0),
    top_n: int = Query(5, ge=1, le=10),
    focus: str = Query(SAMSUNG_TEAM_NAME),
    opponent: str = Query("기아"),
    db: Session = Depends(get_db),
) -> TeamInsightsResponse:
    return team_compare_service.compare_insights(
        db,
        year,
        focus_team=focus,
        opponent_team=opponent,
        min_ab=min_ab,
        min_ip=min_ip,
        top_n=top_n,
    )