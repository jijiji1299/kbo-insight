"""타자·투수 CSV 일괄 적재."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.config import get_settings
from app.database import SessionLocal
from app.services.player_service import refresh_primary_roles

logger = logging.getLogger(__name__)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    settings = get_settings()
    cwd = Path.cwd()

    batting_path = Path(settings.data_csv_path)
    if not batting_path.is_absolute():
        batting_path = cwd / batting_path

    pitching_path = Path(settings.pitching_csv_path)
    if not pitching_path.is_absolute():
        pitching_path = cwd / pitching_path

    try:
        b = import_batting(batting_path)
        p = import_pitching(pitching_path)
    except Exception as exc:
        logger.error("%s", exc)
        sys.exit(1)

    with SessionLocal() as session:
        role_updates = refresh_primary_roles(session)
        session.commit()

    logger.info(
        "적재 완료: 타자 %s행, 투수 %s행 (primary_role 갱신 %s명)",
        b,
        p,
        role_updates,
    )


if __name__ == "__main__":
    main()