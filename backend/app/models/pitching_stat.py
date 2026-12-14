from __future__ import annotations

from decimal import Decimal

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.stat_glossary import stat_comment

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

    era: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2), nullable=True, comment=stat_comment("pitching_stats", "era")
    )
    games: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "games")
    )
    wins: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "wins")
    )
    losses: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "losses")
    )
    saves: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "saves")
    )
    holds: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "holds")
    )
    wpct: Mapped[Decimal | None] = mapped_column(
        Numeric(5, 3),
        nullable=True,
        comment=stat_comment("pitching_stats", "wpct"),
    )
    ip: Mapped[Decimal | None] = mapped_column(
        Numeric(8, 3), nullable=True, comment=stat_comment("pitching_stats", "ip")
    )
    hits_allowed: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "hits_allowed")
    )
    hr_allowed: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "hr_allowed")
    )
    bb: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "bb")
    )
    hbp: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "hbp")
    )
    so: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "so")
    )
    runs_allowed: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "runs_allowed")
    )
    er: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "er")
    )
    whip: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2),
        nullable=True,
        comment=stat_comment("pitching_stats", "whip"),
    )
    gs: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "gs")
    )
    wgs: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "wgs")
    )
    wgr: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "wgr")
    )
    gf: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "gf")
    )
    svo: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "svo")
    )
    ts: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "ts")
    )
    gdp: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "gdp")
    )
    go: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "go")
    )
    ao: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("pitching_stats", "ao")
    )
    go_ao: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2),
        nullable=True,
        comment=stat_comment("pitching_stats", "go_ao"),
    )

    player: Mapped[Player] = relationship("Player", back_populates="pitching_stats")