from __future__ import annotations

from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session

from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import (
    PRIMARY_ROLE_BATTER,
    PRIMARY_ROLE_PITCHER,
    PRIMARY_ROLE_TWO_WAY,
    Player,
)


def get_or_create_player(
    session: Session,
    player_name: str,
    team_name: str,
    *,
    disambiguation_key: str = "",
    display_name: str | None = None,
) -> Player:
    stmt = select(Player).where(
        Player.team_name == team_name,
        Player.player_name == player_name,
        Player.disambiguation_key == disambiguation_key,
    )
    player = session.execute(stmt).scalar_one_or_none()
    if player is not None:
        if display_name and player.display_name != display_name:
            player.display_name = display_name
        return player

    player = Player(
        player_name=player_name,
        team_name=team_name,
        disambiguation_key=disambiguation_key,
        display_name=display_name,
        primary_role=PRIMARY_ROLE_BATTER,
    )
    session.add(player)
    session.flush()
    return player


def cleanup_orphan_players(session: Session) -> int:
    removed = 0
    for player in list(session.execute(select(Player)).scalars().all()):
        has_batting = session.execute(
            select(exists().where(BattingStat.player_id == player.id))
        ).scalar()
        has_pitching = session.execute(
            select(exists().where(PitchingStat.player_id == player.id))
        ).scalar()
        if not has_batting and not has_pitching:
            session.delete(player)
            removed += 1
    return removed


def relink_stats_with_homonyms(session: Session) -> tuple[int, int, int]:
    """투수 era_rank·타자 규칙으로 player_id 재연결. (pitching, batting, deleted_batting)."""
    from app.services.homonym_service import (
        has_homonym_config,
        resolve_batting,
        resolve_pitching,
    )

    pitching_updated = 0
    batting_updated = 0
    batting_deleted = 0

    for stat in session.execute(select(PitchingStat)).scalars().all():
        match = resolve_pitching(
            stat.player_name,
            stat.team_name,
            stat.season_year,
            stat.era_rank,
        )
        key = match.disambiguation_key if match else ""
        display = match.display_name if match else None
        player = get_or_create_player(
            session,
            stat.player_name,
            stat.team_name,
            disambiguation_key=key,
            display_name=display,
        )
        if stat.player_id != player.id:
            stat.player_id = player.id
            pitching_updated += 1

    for stat in list(session.execute(select(BattingStat)).scalars().all()):
        if has_homonym_config(stat.player_name, stat.team_name):
            match = resolve_batting(
                stat.player_name,
                stat.team_name,
                stat.season_year,
                stat.avg_rank,
            )
            if match is None:
                session.delete(stat)
                batting_deleted += 1
                continue
            key = match.disambiguation_key
            display = match.display_name
        else:
            key = ""
            display = None

        player = get_or_create_player(
            session,
            stat.player_name,
            stat.team_name,
            disambiguation_key=key,
            display_name=display,
        )
        if stat.player_id != player.id:
            stat.player_id = player.id
            batting_updated += 1

    session.flush()
    cleanup_orphan_players(session)
    return pitching_updated, batting_updated, batting_deleted


def refresh_primary_roles(session: Session) -> int:
    """stat 존재 여부로 players.primary_role 갱신. 변경된 행 수 반환."""
    players = list(session.execute(select(Player)).scalars().all())
    updated = 0
    for player in players:
        has_batting = session.execute(
            select(
                exists().where(BattingStat.player_id == player.id),
            )
        ).scalar()
        has_pitching = session.execute(
            select(
                exists().where(PitchingStat.player_id == player.id),
            )
        ).scalar()

        if has_batting and has_pitching:
            role = PRIMARY_ROLE_TWO_WAY
        elif has_pitching:
            role = PRIMARY_ROLE_PITCHER
        else:
            role = PRIMARY_ROLE_BATTER

        if player.primary_role != role:
            player.primary_role = role
            updated += 1

    return updated


def count_players_by_role(session: Session) -> dict[str, int]:
    rows = session.execute(
        select(Player.primary_role, func.count()).group_by(Player.primary_role)
    ).all()
    return {role: int(cnt) for role, cnt in rows}