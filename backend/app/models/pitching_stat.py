from __future__ import annotations

from decimal import Decimal

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.player import Player
from app.models.batting_stat import SAMSUNG_TEAM_NAME

__all__ = ["PitchingStat", "SAMSUNG_TEAM_NAME"]


class PitchingStat(Base):
    """삼성 라이온즈 시즌별 투수 기록 (CSV 적재)."""

    __tablename__ = "pitching_stats"
    __table_args__ = (
        UniqueConstraint(
            "season_year",
            "player_name",
            "team_name",
            "games",
            "ip",
            name="uq_pitching_season_player_line",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), index=True)
    season_year: Mapped[int] = mapped_column(Integer, index=True)
    era_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    player_name: Mapped[str] = mapped_column(String(64), index=True)
    team_name: Mapped[str] = mapped_column(String(32))

    era: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    games: Mapped[int] = mapped_column(Integer, default=0)
    wins: Mapped[int] = mapped_column(Integer, default=0)
    losses: Mapped[int] = mapped_column(Integer, default=0)
    saves: Mapped[int] = mapped_column(Integer, default=0)
    holds: Mapped[int] = mapped_column(Integer, default=0)
    wpct: Mapped[Decimal | None] = mapped_column(Numeric(5, 3), nullable=True)
    ip: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    hits_allowed: Mapped[int] = mapped_column(Integer, default=0)
    hr_allowed: Mapped[int] = mapped_column(Integer, default=0)
    bb: Mapped[int] = mapped_column(Integer, default=0)
    hbp: Mapped[int] = mapped_column(Integer, default=0)
    so: Mapped[int] = mapped_column(Integer, default=0)
    runs_allowed: Mapped[int] = mapped_column(Integer, default=0)
    er: Mapped[int] = mapped_column(Integer, default=0)
    whip: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    gs: Mapped[int] = mapped_column(Integer, default=0)
    wgs: Mapped[int] = mapped_column(Integer, default=0)
    wgr: Mapped[int] = mapped_column(Integer, default=0)
    gf: Mapped[int] = mapped_column(Integer, default=0)
    svo: Mapped[int] = mapped_column(Integer, default=0)
    ts: Mapped[int] = mapped_column(Integer, default=0)
    gdp: Mapped[int] = mapped_column(Integer, default=0)
    go: Mapped[int] = mapped_column(Integer, default=0)
    ao: Mapped[int] = mapped_column(Integer, default=0)
    go_ao: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)

    player: Mapped[Player] = relationship("Player", back_populates="pitching_stats")