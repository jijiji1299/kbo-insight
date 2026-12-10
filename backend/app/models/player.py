from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.batting_stat import BattingStat
    from app.models.pitching_stat import PitchingStat

PRIMARY_ROLE_BATTER = "batter"
PRIMARY_ROLE_PITCHER = "pitcher"
PRIMARY_ROLE_TWO_WAY = "two_way"

PrimaryRole = str


class Player(Base):
    """선수 기본 정보 (타자·투수 stat CSV에서 추출)."""

    __tablename__ = "players"
    __table_args__ = (
        UniqueConstraint(
            "team_name",
            "player_name",
            "disambiguation_key",
            name="uq_player_team_identity",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_name: Mapped[str] = mapped_column(String(64), index=True)
    team_name: Mapped[str] = mapped_column(String(32))
    disambiguation_key: Mapped[str] = mapped_column(String(32), default="")
    display_name: Mapped[str | None] = mapped_column(String(64), nullable=True)
    primary_role: Mapped[str] = mapped_column(String(16), default=PRIMARY_ROLE_BATTER)

    batting_stats: Mapped[list[BattingStat]] = relationship(
        "BattingStat",
        back_populates="player",
    )
    pitching_stats: Mapped[list[PitchingStat]] = relationship(
        "PitchingStat",
        back_populates="player",
    )