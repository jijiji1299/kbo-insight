from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml

from app.config import get_settings


@dataclass(frozen=True)
class HomonymMatch:
    disambiguation_key: str
    display_name: str


def _default_homonyms_path() -> Path:
    settings = get_settings()
    path = Path(settings.player_homonyms_path)
    if not path.is_absolute():
        path = Path.cwd() / path
    return path


@lru_cache
def _load_homonym_config(path_str: str) -> dict[str, Any]:
    path = Path(path_str)
    if not path.is_file():
        return {}
    with path.open(encoding="utf-8") as fp:
        data = yaml.safe_load(fp)
    return data if isinstance(data, dict) else {}


def _config() -> dict[str, Any]:
    return _load_homonym_config(str(_default_homonyms_path()))


def has_homonym_config(player_name: str, team_name: str) -> bool:
    team_map = _config().get(player_name)
    if not isinstance(team_map, dict):
        return False
    return team_name in team_map


def resolve_pitching(
    player_name: str,
    team_name: str,
    season_year: int,
    era_rank: int | None,
) -> HomonymMatch | None:
    if era_rank is None:
        return None
    team_map = _config().get(player_name)
    if not isinstance(team_map, dict):
        return None
    variants = team_map.get(team_name)
    if not isinstance(variants, dict):
        return None
    for key, spec in variants.items():
        if not isinstance(spec, dict):
            continue
        ranks = spec.get("pitching_rank_by_season") or {}
        if ranks.get(season_year) == era_rank:
            display = spec.get("display_name") or player_name
            return HomonymMatch(disambiguation_key=str(key), display_name=str(display))
    return None


def resolve_batting(
    player_name: str,
    team_name: str,
    season_year: int,
    avg_rank: int | None,
) -> HomonymMatch | None:
    if avg_rank is None:
        return None
    team_map = _config().get(player_name)
    if not isinstance(team_map, dict):
        return None
    variants = team_map.get(team_name)
    if not isinstance(variants, dict):
        return None
    for key, spec in variants.items():
        if not isinstance(spec, dict):
            continue
        ranks = spec.get("batting_rank_by_season") or {}
        if ranks.get(season_year) == avg_rank:
            display = spec.get("display_name") or player_name
            return HomonymMatch(disambiguation_key=str(key), display_name=str(display))
    return None


def clear_homonym_cache() -> None:
    _load_homonym_config.cache_clear()