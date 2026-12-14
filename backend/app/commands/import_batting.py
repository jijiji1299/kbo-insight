"""CSV 타자 기록 적재 CLI.

실행 (backend 디렉터리):
    python -m app.commands.import_batting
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
from app.models.batting_stat import BattingStat
from app.models.player import Player  # noqa: F401 — create_all에 players 테이블 등록
from app.services.homonym_service import has_homonym_config, resolve_batting
from app.services.player_service import link_player_for_stat
from app.services.team_service import is_importable_team, normalize_team_name

logger = logging.getLogger(__name__)

# CSV 헤더(한글) → 모델 필드. 용어: XR=추정득점, ISOP=순수장타율, GPA=(1.8×출루율+장타율)/4 등 (파일에 있는 컬럼만)
CSV_FIELD_MAP: dict[str, str] = {
    "년도": "season_year",
    "순위": "avg_rank",
    "선수명": "player_name",
    "팀명": "team_name",
    "AVG": "avg",
    "G": "games",
    "PA": "pa",
    "AB": "ab",
    "R": "runs",
    "H": "hits",
    "2B": "doubles",
    "3B": "triples",
    "HR": "hr",
    "TB": "tb",
    "RBI": "rbi",
    "SAC": "sac",
    "SF": "sf",
    "XBH": "xbh",
    "GO": "go",
    "AO": "ao",
    "GO/AO": "go_ao",
    "GW RBI": "gw_rbi",
    "BB/K": "bb_k",
    "P/PA": "pitches_per_pa",
    "ISOP": "isop",
    "XR": "xr",
    "GPA": "gpa",
}

INT_FIELDS = frozenset(
    {
        "season_year",
        "avg_rank",
        "games",
        "pa",
        "ab",
        "runs",
        "hits",
        "doubles",
        "triples",
        "hr",
        "tb",
        "rbi",
        "sac",
        "sf",
        "xbh",
        "go",
        "ao",
        "gw_rbi",
    }
)
DECIMAL_FIELDS = frozenset(
    {"avg", "go_ao", "bb_k", "pitches_per_pa", "isop", "xr", "gpa"}
)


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


def _row_to_model(row: dict[str, str]) -> BattingStat | None:
    data: dict[str, object] = {}
    for csv_key, field in CSV_FIELD_MAP.items():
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
        elif field == "avg_rank":
            data[field] = _parse_optional_int(raw)
        elif field in INT_FIELDS:
            data[field] = _parse_int_default_zero(raw)
        elif field in DECIMAL_FIELDS:
            data[field] = _parse_optional_decimal(raw)

    team = str(data.get("team_name", ""))
    if not is_importable_team(team):
        logger.warning("허용 팀이 아닌 행 스킵: %s (%s)", data.get("player_name"), team)
        return None

    player = data.get("player_name")
    if not player:
        return None

    stat = BattingStat(**data)  # type: ignore[arg-type]

    expected_xbh = stat.doubles + stat.triples + stat.hr
    if stat.xbh != expected_xbh:
        logger.warning(
            "XBH 불일치 %s %s: csv=%s calc=%s",
            stat.season_year,
            stat.player_name,
            stat.xbh,
            expected_xbh,
        )

    return stat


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

                if has_homonym_config(stat.player_name, stat.team_name):
                    match = resolve_batting(
                        stat.player_name,
                        stat.team_name,
                        stat.season_year,
                        stat.avg_rank,
                    )
                    if match is None:
                        logger.warning(
                            "동명이인 타자 규칙 없음, 스킵: %s %s %s",
                            stat.season_year,
                            stat.player_name,
                            stat.avg_rank,
                        )
                        continue
                    player = link_player_for_stat(
                        session,
                        stat.player_name,
                        stat.team_name,
                        disambiguation_key=match.disambiguation_key,
                        display_name=match.display_name,
                    )
                else:
                    player = link_player_for_stat(
                        session, stat.player_name, stat.team_name
                    )
                stat.player_id = player.id

                existing = session.execute(
                    select(BattingStat).where(
                        BattingStat.season_year == stat.season_year,
                        BattingStat.player_name == stat.player_name,
                        BattingStat.team_name == stat.team_name,
                        BattingStat.games == stat.games,
                        BattingStat.pa == stat.pa,
                        BattingStat.ab == stat.ab,
                    )
                ).scalar_one_or_none()

                if existing is None:
                    session.add(stat)
                else:
                    existing.player_id = player.id
                    for field in CSV_FIELD_MAP.values():
                        setattr(existing, field, getattr(stat, field))
                rows_loaded += 1

            session.commit()

    return rows_loaded


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="타자 CSV 적재")
    parser.add_argument(
        "path",
        nargs="?",
        help="CSV 경로 (생략 시 settings.data_csv_path)",
    )
    args = parser.parse_args()
    settings = get_settings()
    path = Path(args.path or settings.data_csv_path)
    if not path.is_absolute():
        path = Path.cwd() / path

    try:
        count = import_csv(path)
    except Exception as exc:
        logger.error("%s", exc)
        sys.exit(1)

    logger.info("적재 완료: %s행 (%s)", count, path)


if __name__ == "__main__":
    main()