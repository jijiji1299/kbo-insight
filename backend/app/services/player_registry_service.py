from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml

from app.config import get_settings
from app.models.player import (
    PRIMARY_ROLE_BATTER,
    PRIMARY_ROLE_PITCHER,
    PRIMARY_ROLE_TWO_WAY,
)


@dataclass(frozen=True)
class TransferPlayer:
    player_name: str
    disambiguation_key: str
    current_team: str


@dataclass(frozen=True)
class CanonicalRole:
    player_name: str
    team_name: str
    primary_role: str
    batting_ignore_if_pa_lte: int | None = None
    pitching_ignore_if_ip_lte: Decimal | None = None


def _resolve_path(setting_path: str) -> Path:
    path = Path(setting_path)
    if not path.is_absolute():
        path = Path.cwd() / path
    return path


def _load_yaml_list(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    with path.open(encoding="utf-8") as fp:
        data = yaml.safe_load(fp)
    if not isinstance(data, list):
        return []
    return [row for row in data if isinstance(row, dict)]


@lru_cache
def _transfer_entries(path_str: str) -> tuple[TransferPlayer, ...]:
    entries: list[TransferPlayer] = []
    for row in _load_yaml_list(Path(path_str)):
        name = str(row.get("player_name", "")).strip()
        if not name:
            continue
        key = str(row.get("disambiguation_key", "") or "")
        current = str(row.get("current_team", "")).strip()
        if not current:
            continue
        entries.append(
            TransferPlayer(
                player_name=name,
                disambiguation_key=key,
                current_team=current,
            )
        )
    return tuple(entries)


@lru_cache
def _canonical_entries(path_str: str) -> tuple[CanonicalRole, ...]:
    entries: list[CanonicalRole] = []
    for row in _load_yaml_list(Path(path_str)):
        name = str(row.get("player_name", "")).strip()
        team = str(row.get("team_name", "")).strip()
        role = str(row.get("primary_role", "")).strip()
        if not name or not team or not role:
            continue
        pa_lte = row.get("batting_ignore_if_pa_lte")
        ip_lte = row.get("pitching_ignore_if_ip_lte")
        entries.append(
            CanonicalRole(
                player_name=name,
                team_name=team,
                primary_role=role,
                batting_ignore_if_pa_lte=int(pa_lte) if pa_lte is not None else None,
                pitching_ignore_if_ip_lte=Decimal(str(ip_lte))
                if ip_lte is not None
                else None,
            )
        )
    return tuple(entries)


def _transfers_path() -> Path:
    return _resolve_path(get_settings().player_transfers_path)


def _canonical_path() -> Path:
    return _resolve_path(get_settings().player_canonical_roles_path)


def get_transfer_player(
    player_name: str,
    disambiguation_key: str = "",
) -> TransferPlayer | None:
    for entry in _transfer_entries(str(_transfers_path())):
        if (
            entry.player_name == player_name
            and entry.disambiguation_key == disambiguation_key
        ):
            return entry
    return None


def get_canonical_role(
    player_name: str,
    player_team_name: str,
) -> CanonicalRole | None:
    for entry in _canonical_entries(str(_canonical_path())):
        if entry.player_name == player_name and entry.team_name == player_team_name:
            return entry
    return None


def fixed_primary_role(role: str) -> str | None:
    if role in (PRIMARY_ROLE_BATTER, PRIMARY_ROLE_PITCHER, PRIMARY_ROLE_TWO_WAY):
        return role
    return None


def clear_player_registry_cache() -> None:
    _transfer_entries.cache_clear()
    _canonical_entries.cache_clear()