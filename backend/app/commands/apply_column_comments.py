"""PostgreSQL 컬럼 COMMENT 적용 (data/stat_glossary.json).

실행 (backend 디렉터리):
    python -m app.commands.apply_column_comments
"""

from __future__ import annotations

import logging
import sys

from sqlalchemy import text

from app.database import engine
from app.stat_glossary import db_comment_entries

logger = logging.getLogger(__name__)


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    if engine.dialect.name != "postgresql":
        logger.error("PostgreSQL 전용입니다 (현재: %s)", engine.dialect.name)
        return 1

    entries = db_comment_entries()
    with engine.begin() as conn:
        for table, column, comment in entries:
            conn.execute(
                text(
                    f'COMMENT ON COLUMN "{table}"."{column}" IS :comment'
                ),
                {"comment": comment},
            )
            logger.info("COMMENT %s.%s <- %s", table, column, comment)

    logger.info("applied %d column comments", len(entries))
    return 0


if __name__ == "__main__":
    sys.exit(main())