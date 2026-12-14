from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import Player
from app.schemas.batting import BattingStatRead
from app.schemas.pitching import PitchingStatRead


def player_display_label(player: Player | None) -> str | None:
    if player is None:
        return None
    if player.display_name and player.display_name.strip():
        return player.display_name.strip()
    return player.player_name


def pitching_stat_read(stat: PitchingStat, player: Player | None = None) -> PitchingStatRead:
    p = player if player is not None else getattr(stat, "player", None)
    read = PitchingStatRead.model_validate(stat)
    return read.model_copy(
        update={
            "player_id": stat.player_id,
            "display_name": player_display_label(p),
        }
    )


def batting_stat_read(stat: BattingStat, player: Player | None = None) -> BattingStatRead:
    p = player if player is not None else getattr(stat, "player", None)
    read = BattingStatRead.model_validate(stat)
    return read.model_copy(
        update={
            "player_id": stat.player_id,
            "display_name": player_display_label(p),
        }
    )


def load_player(db: Session, stat: PitchingStat | BattingStat) -> Player | None:
    if getattr(stat, "player", None) is not None:
        return stat.player
    return db.get(Player, stat.player_id)