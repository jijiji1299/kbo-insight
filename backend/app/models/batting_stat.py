from __future__ import annotations

from decimal import Decimal

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.stat_glossary import stat_comment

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

    avg: Mapped[Decimal | None] = mapped_column(
        Numeric(5, 3), nullable=True, comment=stat_comment("batting_stats", "avg")
    )
    games: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "games")
    )
    pa: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "pa")
    )
    ab: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "ab")
    )
    runs: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "runs")
    )
    hits: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "hits")
    )
    doubles: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "doubles")
    )
    triples: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "triples")
    )
    hr: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "hr")
    )
    tb: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "tb")
    )
    rbi: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "rbi")
    )
    sac: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "sac")
    )
    sf: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "sf")
    )
    xbh: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "xbh")
    )
    go: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "go")
    )
    ao: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "ao")
    )
    go_ao: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2),
        nullable=True,
        comment=stat_comment("batting_stats", "go_ao"),
    )
    gw_rbi: Mapped[int] = mapped_column(
        Integer, default=0, comment=stat_comment("batting_stats", "gw_rbi")
    )
    bb_k: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2),
        nullable=True,
        comment=stat_comment("batting_stats", "bb_k"),
    )
    pitches_per_pa: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 2),
        nullable=True,
        comment=stat_comment("batting_stats", "pitches_per_pa"),
    )
    isop: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 3),
        nullable=True,
        comment=stat_comment("batting_stats", "isop"),
    )
    xr: Mapped[Decimal | None] = mapped_column(
        Numeric(8, 1),
        nullable=True,
        comment=stat_comment("batting_stats", "xr"),
    )
    gpa: Mapped[Decimal | None] = mapped_column(
        Numeric(6, 3),
        nullable=True,
        comment=stat_comment("batting_stats", "gpa"),
    )

    player: Mapped[Player] = relationship("Player", back_populates="batting_stats")