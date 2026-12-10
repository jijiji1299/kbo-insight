from __future__ import annotations

from decimal import Decimal

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.player import Player

SAMSUNG_TEAM_NAME = "삼성"


class BattingStat(Base):
    """삼성 라이온즈 시즌별 타자 기록 (CSV 적재)."""

    __tablename__ = "batting_stats"
    __table_args__ = (
        UniqueConstraint(
            "season_year",
            "player_name",
            "team_name",
            "games",
            "pa",
            "ab",
            name="uq_batting_season_player_line",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), index=True)
    season_year: Mapped[int] = mapped_column(Integer, index=True)
    avg_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    player_name: Mapped[str] = mapped_column(String(64), index=True)
    team_name: Mapped[str] = mapped_column(String(32))

    avg: Mapped[Decimal | None] = mapped_column(Numeric(5, 3), nullable=True)
    games: Mapped[int] = mapped_column(Integer, default=0)
    pa: Mapped[int] = mapped_column(Integer, default=0)
    ab: Mapped[int] = mapped_column(Integer, default=0)
    runs: Mapped[int] = mapped_column(Integer, default=0)
    hits: Mapped[int] = mapped_column(Integer, default=0)
    doubles: Mapped[int] = mapped_column(Integer, default=0)
    triples: Mapped[int] = mapped_column(Integer, default=0)
    hr: Mapped[int] = mapped_column(Integer, default=0)
    tb: Mapped[int] = mapped_column(Integer, default=0)
    rbi: Mapped[int] = mapped_column(Integer, default=0)
    sac: Mapped[int] = mapped_column(Integer, default=0)
    sf: Mapped[int] = mapped_column(Integer, default=0)
    xbh: Mapped[int] = mapped_column(Integer, default=0)
    go: Mapped[int] = mapped_column(Integer, default=0)
    ao: Mapped[int] = mapped_column(Integer, default=0)
    go_ao: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    gw_rbi: Mapped[int] = mapped_column(Integer, default=0)
    bb_k: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    pitches_per_pa: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    isop: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    xr: Mapped[Decimal | None] = mapped_column(Numeric(8, 1), nullable=True)
    gpa: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)

    player: Mapped[Player] = relationship("Player", back_populates="batting_stats")