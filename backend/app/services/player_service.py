from __future__ import annotations

from decimal import Decimal
from typing import Literal

from fastapi import HTTPException, status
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
from app.schemas.player import PlayerAmbiguousDetail, PlayerCandidate
from app.services.player_registry_service import (
    get_canonical_role,
    get_transfer_player,
)
from app.services.stat_read import player_display_label

StatKind = Literal["batting", "pitching"]


def _primary_role_filter(stat_kind: StatKind):
    if stat_kind == "batting":
        return Player.primary_role.in_((PRIMARY_ROLE_BATTER, PRIMARY_ROLE_TWO_WAY))
    return Player.primary_role.in_((PRIMARY_ROLE_PITCHER, PRIMARY_ROLE_TWO_WAY))


def candidate_label(player: Player) -> str:
    display = player_display_label(player)
    if display and display.strip() != player.player_name:
        return f"{display.strip()} · {player.team_name}"
    return f"{player.player_name} ({player.team_name})"


def _raise_player_ambiguous(query: str, players: list[Player]) -> None:
    detail = PlayerAmbiguousDetail(
        query=query,
        message="같은 이름의 선수가 여러 명입니다. 아래에서 선택해 주세요.",
        candidates=[
            PlayerCandidate(
                id=p.id,
                player_name=p.player_name,
                display_name=p.display_name,
                team_name=p.team_name,
                primary_role=p.primary_role,
                label=candidate_label(p),
            )
            for p in players
        ],
    )
    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=detail.model_dump(),
    )


def resolve_player_id(
    session: Session,
    identifier: str,
    *,
    stat_kind: StatKind,
) -> int:
    """숫자 id, display_name, 또는 맥락 내 유일한 player_name으로 선수 id를 조회."""
    key = identifier.strip()
    if not key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="선수 없음",
        )

    role_filter = _primary_role_filter(stat_kind)

    if key.isdigit():
        player = session.get(Player, int(key))
        if player is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="선수 없음",
            )
        return player.id

    by_display = list(
        session.execute(
            select(Player).where(Player.display_name == key, role_filter)
        ).scalars().all()
    )
    if len(by_display) == 1:
        return by_display[0].id
    if len(by_display) > 1:
        _raise_player_ambiguous(key, by_display)

    by_name = list(
        session.execute(
            select(Player).where(Player.player_name == key, role_filter)
        ).scalars().all()
    )
    if len(by_name) == 1:
        return by_name[0].id
    if len(by_name) > 1:
        _raise_player_ambiguous(key, by_name)

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="선수 없음",
    )


def get_player_or_404(session: Session, player_id: int) -> Player:
    player = session.get(Player, player_id)
    if player is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="선수 없음",
        )
    return player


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


def _merge_duplicate_players(
    session: Session,
    keep: Player,
    duplicates: list[Player],
) -> None:
    for duplicate in duplicates:
        if duplicate.id == keep.id:
            continue
        for stat in session.execute(
            select(BattingStat).where(BattingStat.player_id == duplicate.id)
        ).scalars():
            stat.player_id = keep.id
        for stat in session.execute(
            select(PitchingStat).where(PitchingStat.player_id == duplicate.id)
        ).scalars():
            stat.player_id = keep.id
        session.delete(duplicate)
    session.flush()


def link_player_for_stat(
    session: Session,
    player_name: str,
    stat_team_name: str,
    *,
    disambiguation_key: str = "",
    display_name: str | None = None,
) -> Player:
    """stat 행에 연결할 Player (이적 선수는 팀 무관 단일 id)."""
    transfer = get_transfer_player(player_name, disambiguation_key)
    if transfer is not None:
        stmt = select(Player).where(
            Player.player_name == player_name,
            Player.disambiguation_key == disambiguation_key,
        )
        matches = list(session.execute(stmt).scalars().all())
        if len(matches) == 1:
            player = matches[0]
            if player.team_name != transfer.current_team:
                player.team_name = transfer.current_team
            if display_name and player.display_name != display_name:
                player.display_name = display_name
            return player
        if len(matches) > 1:
            preferred = next(
                (p for p in matches if p.team_name == transfer.current_team),
                matches[0],
            )
            _merge_duplicate_players(session, preferred, matches)
            if preferred.team_name != transfer.current_team:
                preferred.team_name = transfer.current_team
            return preferred

        return get_or_create_player(
            session,
            player_name,
            transfer.current_team,
            disambiguation_key=disambiguation_key,
            display_name=display_name,
        )

    return get_or_create_player(
        session,
        player_name,
        stat_team_name,
        disambiguation_key=disambiguation_key,
        display_name=display_name,
    )


def _batting_counts_for_role(
    session: Session,
    player: Player,
    canonical_batting_ignore_pa_lte: int | None,
) -> bool:
    batting_rows = list(
        session.execute(
            select(BattingStat).where(BattingStat.player_id == player.id)
        ).scalars().all()
    )
    threshold = canonical_batting_ignore_pa_lte
    for stat in batting_rows:
        if stat.pa <= 0:
            continue
        if threshold is not None and stat.pa <= threshold:
            continue
        return True
    return False


def _pitching_counts_for_role(
    session: Session,
    player: Player,
    canonical_pitching_ignore_ip_lte: Decimal | None,
) -> bool:
    pitching_rows = list(
        session.execute(
            select(PitchingStat).where(PitchingStat.player_id == player.id)
        ).scalars().all()
    )
    threshold = canonical_pitching_ignore_ip_lte
    for stat in pitching_rows:
        ip = stat.ip or Decimal(0)
        if ip <= 0:
            continue
        if threshold is not None and ip <= threshold:
            continue
        return True
    return False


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
        player = link_player_for_stat(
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

        player = link_player_for_stat(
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
        canonical = get_canonical_role(player.player_name, player.team_name)
        if canonical is not None and canonical.primary_role in (
            PRIMARY_ROLE_BATTER,
            PRIMARY_ROLE_PITCHER,
            PRIMARY_ROLE_TWO_WAY,
        ):
            role = canonical.primary_role
        else:
            ignore_pa = (
                canonical.batting_ignore_if_pa_lte if canonical else None
            )
            ignore_ip = (
                canonical.pitching_ignore_if_ip_lte if canonical else None
            )
            has_batting = _batting_counts_for_role(session, player, ignore_pa)
            has_pitching = _pitching_counts_for_role(session, player, ignore_ip)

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