"""기록 약어 한글명 — data/stat_glossary.json 단일 출처."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal

StatContext = Literal["batting", "pitching"]

_GLOSSARY_PATH = (
    Path(__file__).resolve().parent.parent.parent / "data" / "stat_glossary.json"
)


@lru_cache
def _load() -> dict[str, Any]:
    return json.loads(_GLOSSARY_PATH.read_text(encoding="utf-8"))


def column_comment(table: str, column: str) -> str | None:
    for entry in _load().get("dbColumns", []):
        if entry.get("table") == table and entry.get("column") == column:
            return entry.get("comment")
    return None


def stat_comment(table: str, column: str) -> str:
    text = column_comment(table, column)
    if text is None:
        raise KeyError(f"no glossary comment for {table}.{column}")
    return text


def db_comment_entries() -> list[tuple[str, str, str]]:
    out: list[tuple[str, str, str]] = []
    for entry in _load().get("dbColumns", []):
        table = entry["table"]
        column = entry["column"]
        comment = entry["comment"]
        out.append((table, column, comment))
    return out


def tooltip_by_abbr(abbr: str, context: StatContext = "batting") -> str | None:
    key = "byAbbrBatting" if context == "batting" else "byAbbrPitching"
    return _load().get(key, {}).get(abbr)