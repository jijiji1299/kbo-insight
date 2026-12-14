from __future__ import annotations

from functools import lru_cache

from app.config import get_settings

TEAM_ALIASES: dict[str, str] = {
    "KIA": "기아",
    "kia": "기아",
}


def normalize_team_name(raw: str) -> str:
    text = raw.strip()
    return TEAM_ALIASES.get(text, text)


@lru_cache
def import_team_names_set() -> frozenset[str]:
    settings = get_settings()
    names = {
        normalize_team_name(part)
        for part in settings.import_team_names.split(",")
        if part.strip()
    }
    return frozenset(names)


def is_importable_team(team_name: str) -> bool:
    return normalize_team_name(team_name) in import_team_names_set()


def clear_team_cache() -> None:
    import_team_names_set.cache_clear()