"""투수 CSV 적재 CLI.

실행 (backend 디렉터리):
    python -m app.commands.import_pitching
"""

from __future__ import annotations

import argparse
import csv
import logging
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models.pitching_stat import PitchingStat
from app.models.player import Player  # noqa: F401 — create_all에 players 테이블 등록
from app.services.homonym_service import resolve_pitching
from app.services.player_service import link_player_for_stat
from app.services.team_service import is_importable_team, normalize_team_name
from app.utils.innings import parse_innings_pitched

logger = logging.getLogger(__name__)

CSV_FIELD_MAP: dict[str, str] = {
    "년도": "season_year",
    "순위": "era_rank",
    "선수명": "player_name",
    "팀명": "team_name",
    "ERA": "era",
    "G": "games",
    "W": "wins",
    "L": "losses",
    "SV": "saves",
    "HLD": "holds",
    "WPCT": "wpct",
    "IP": "ip",
    "H": "hits_allowed",
    "HR": "hr_allowed",
    "BB": "bb",
    "HBP": "hbp",
    "SO": "so",
    "R": "runs_allowed",
    "ER": "er",
    "WHIP": "whip",
    "GS": "gs",
    "Wgs": "wgs",
    "Wgr": "wgr",
    "GF": "gf",
    "SVO": "svo",
    "TS": "ts",
    "GDP": "gdp",
    "GO": "go",
    "AO": "ao",
    "GO/AO": "go_ao",
}

INT_FIELDS = frozenset(
    {
        "season_year",
        "era_rank",
        "games",
        "wins",
        "losses",
        "saves",
        "holds",
        "hits_allowed",
        "hr_allowed",
        "bb",
        "hbp",
        "so",
        "runs_allowed",
        "er",
        "gs",
        "wgs",
        "wgr",
        "gf",
        "svo",
        "ts",
        "gdp",
        "go",
        "ao",
    }
)
DECIMAL_FIELDS = frozenset({"era", "wpct", "whip", "go_ao"})


def _parse_optional_int(raw: str) -> int | None:
    text = raw.strip()
    if text in ("", "-"):
        return None
    return int(text)


def _parse_int_default_zero(raw: str) -> int:
    value = _parse_optional_int(raw)
    return value if value is not None else 0


def _parse_optional_decimal(raw: str) -> Decimal | None:
    text = raw.strip()
    if text in ("", "-"):
        return None
    try:
        return Decimal(text)
    except InvalidOperation:
        return None


def _row_to_model(row: dict[str, str]) -> PitchingStat | None:
    data: dict[str, object] = {}
    ip_raw = row.get("IP", "").strip()

    for csv_key, field in CSV_FIELD_MAP.items():
        if field == "ip":
            continue
        raw = row.get(csv_key, "").strip()
        if field == "player_name":
            data[field] = raw
        elif field == "team_name":
            data[field] = normalize_team_name(raw)
        elif field == "season_year":
            parsed = _parse_optional_int(raw)
            if parsed is None:
                return None
            data[field] = parsed
        elif field == "era_rank":
            data[field] = _parse_optional_int(raw)
        elif field in INT_FIELDS:
            data[field] = _parse_int_default_zero(raw)
        elif field in DECIMAL_FIELDS:
            data[field] = _parse_optional_decimal(raw)

    data["ip"] = parse_innings_pitched(ip_raw)
    team = str(data.get("team_name", ""))
    if not is_importable_team(team):
        return None
    if not data.get("player_name"):
        return None

    return PitchingStat(**data)  # type: ignore[arg-type]


def import_csv(path: Path, db_engine: Engine | None = None) -> int:
    if not path.is_file():
        raise FileNotFoundError(f"CSV 없음: {path}")

    active_engine = db_engine or engine
    session_factory = (
        SessionLocal
        if db_engine is None
        else sessionmaker(autocommit=False, autoflush=False, bind=active_engine)
    )

    Base.metadata.create_all(bind=active_engine)

    rows_loaded = 0
    with path.open(encoding="utf-8-sig", newline="") as fp:
        reader = csv.DictReader(fp)
        missing = set(CSV_FIELD_MAP) - set(reader.fieldnames or [])
        if missing:
            raise ValueError(f"CSV 헤더 누락: {missing}")

        with session_factory() as session:
            for row in reader:
                stat = _row_to_model(row)
                if stat is None:
                    continue

                match = resolve_pitching(
                    stat.player_name,
                    stat.team_name,
                    stat.season_year,
                    stat.era_rank,
                )
                player = link_player_for_stat(
                    session,
                    stat.player_name,
                    stat.team_name,
                    disambiguation_key=match.disambiguation_key if match else "",
                    display_name=match.display_name if match else None,
                )
                stat.player_id = player.id

                existing = session.execute(
                    select(PitchingStat).where(
                        PitchingStat.season_year == stat.season_year,
                        PitchingStat.player_name == stat.player_name,
                        PitchingStat.team_name == stat.team_name,
                        PitchingStat.games == stat.games,
                        PitchingStat.ip == stat.ip,
                    )
                ).scalar_one_or_none()

                if existing is None:
                    session.add(stat)
                else:
                    existing.player_id = player.id
                    for field in set(CSV_FIELD_MAP.values()) | {"ip"}:
                        setattr(existing, field, getattr(stat, field))
                rows_loaded += 1

            session.commit()

    return rows_loaded


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="투수 CSV 적재")
    parser.add_argument(
        "path",
        nargs="?",
        help="CSV 경로 (생략 시 settings.pitching_csv_path)",
    )
    args = parser.parse_args()
    settings = get_settings()
    path = Path(args.path or settings.pitching_csv_path)
    if not path.is_absolute():
        path = Path.cwd() / path

    try:
        count = import_csv(path)
    except Exception as exc:
        logger.error("%s", exc)
        sys.exit(1)

    logger.info("투수 적재 완료: %s행 (%s)", count, path)


if __name__ == "__main__":
    main()