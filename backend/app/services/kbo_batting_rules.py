"""KBO 타격 관련 공통 규칙."""

from __future__ import annotations

import math

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models.batting_stat import BattingStat

# 타율·장타율 등 규정 타격 지표: 팀 경기 수 × 3.1 이상 타석 (KBO 규정)
QUALIFIED_PA_GAMES_FACTOR = 3.1


def team_season_games(db: Session, year: int, team_name: str) -> int:
    """해당 팀·시즌 기록 중 games 최댓값을 팀 경기 수로 사용."""
    value = db.execute(
        select(func.max(BattingStat.games)).where(
            BattingStat.season_year == year,
            BattingStat.team_name == team_name,
        )
    ).scalar_one_or_none()
    return int(value or 0)


def kbo_qualified_pa_threshold(db: Session, year: int, team_name: str) -> int:
    games = team_season_games(db, year, team_name)
    if games <= 0:
        return 0
    return math.floor(games * QUALIFIED_PA_GAMES_FACTOR)