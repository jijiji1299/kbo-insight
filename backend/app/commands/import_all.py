"""타자·투수 CSV 일괄 적재."""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from sqlalchemy import delete
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import Player  # noqa: F401
from app.services.player_service import refresh_primary_roles

logger = logging.getLogger(__name__)

# backend 기준 ../data — 삼성 → 기아 → KT 순 (이적·player_id 연결)
ALL_TEAM_CSVS: tuple[tuple[str, str, str], ...] = (
    (
        "삼성",
        "../data/samsung_batting_stats_full_2024_2026.csv",
        "../data/samsung_pitching_stats_2024_2026.csv",
    ),
    (
        "기아",
        "../data/kia_batting_stats_2024_2026.csv",
        "../data/kia_pitching_stats_2024_2026.csv",
    ),
    (
        "KT",
        "../data/kt_batting_stats_2024_2026.csv",
        "../data/kt_pitching_stats_2024_2026.csv",
    ),
)


def _resolve_csv(path_str: str, cwd: Path) -> Path:
    path = Path(path_str)
    if not path.is_absolute():
        path = cwd / path
    return path


def reset_stat_tables(session: Session) -> None:
    session.execute(delete(PitchingStat))
    session.execute(delete(BattingStat))
    session.execute(delete(Player))
    session.commit()


def import_all_teams(
    *,
    reset: bool = False,
    cwd: Path | None = None,
    db_engine: Engine | None = None,
) -> tuple[int, int, int]:
    """전 구단 CSV 적재. (타자 행 수, 투수 행 수, primary_role 갱신 수)."""
    workdir = cwd or Path.cwd()
    active_engine = db_engine or engine
    session_factory = (
        SessionLocal
        if db_engine is None
        else sessionmaker(autocommit=False, autoflush=False, bind=active_engine)
    )

    Base.metadata.create_all(bind=active_engine)

    with session_factory() as session:
        if reset:
            reset_stat_tables(session)
            logger.info("batting_stats, pitching_stats, players 비움")

    batting_total = 0
    pitching_total = 0
    for label, bat_rel, pit_rel in ALL_TEAM_CSVS:
        bat_path = _resolve_csv(bat_rel, workdir)
        pit_path = _resolve_csv(pit_rel, workdir)
        logger.info("%s 적재: %s", label, bat_path.name)
        batting_total += import_batting(bat_path, db_engine=active_engine)
        pitching_total += import_pitching(pit_path, db_engine=active_engine)

    with session_factory() as session:
        role_updates = refresh_primary_roles(session)
        session.commit()

    return batting_total, pitching_total, role_updates


def import_samsung_only(cwd: Path) -> tuple[int, int, int]:
    settings = get_settings()
    batting_path = _resolve_csv(settings.data_csv_path, cwd)
    pitching_path = _resolve_csv(settings.pitching_csv_path, cwd)
    b = import_batting(batting_path)
    p = import_pitching(pitching_path)
    with SessionLocal() as session:
        role_updates = refresh_primary_roles(session)
        session.commit()
    return b, p, role_updates


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="타자·투수 CSV 일괄 적재")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="적재 전 batting_stats, pitching_stats, players 전량 삭제 후 삼성·기아·KT 순 적재",
    )
    args = parser.parse_args()
    cwd = Path.cwd()

    try:
        if args.reset:
            b, p, role_updates = import_all_teams(reset=True, cwd=cwd)
        else:
            b, p, role_updates = import_samsung_only(cwd)
    except Exception as exc:
        logger.error("%s", exc)
        sys.exit(1)

    logger.info(
        "적재 완료: 타자 %s행, 투수 %s행 (primary_role 갱신 %s명)",
        b,
        p,
        role_updates,
    )


if __name__ == "__main__":
    main()