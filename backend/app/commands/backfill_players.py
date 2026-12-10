"""기존 DB에 players 테이블·player_id FK 컬럼을 추가하고 채웁니다.

실행 (backend 디렉터리):
    python -m app.commands.backfill_players
"""

from __future__ import annotations

import logging
import sys

from sqlalchemy import inspect, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base, SessionLocal, engine
from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import Player  # noqa: F401
from app.services.player_service import (
    get_or_create_player,
    refresh_primary_roles,
    relink_stats_with_homonyms,
)

logger = logging.getLogger(__name__)

_FK_BATTING = "fk_batting_stats_player_id"
_FK_PITCHING = "fk_pitching_stats_player_id"
_OLD_UQ = "uq_player_team_name"
_NEW_UQ = "uq_player_team_identity"


def _column_names(active_engine: Engine, table: str) -> set[str]:
    return {c["name"] for c in inspect(active_engine).get_columns(table)}


def _is_postgresql(active_engine: Engine) -> bool:
    return active_engine.dialect.name == "postgresql"


def _unique_constraint_names(active_engine: Engine, table: str) -> set[str]:
    return {u["name"] for u in inspect(active_engine).get_unique_constraints(table)}


def _ensure_player_identity_columns(active_engine: Engine) -> None:
    if "players" not in inspect(active_engine).get_table_names():
        return
    cols = _column_names(active_engine, "players")
    with active_engine.begin() as conn:
        if "disambiguation_key" not in cols:
            logger.info("players.disambiguation_key 컬럼 추가")
            if _is_postgresql(active_engine):
                conn.execute(
                    text(
                        "ALTER TABLE players ADD COLUMN disambiguation_key "
                        "VARCHAR(32) NOT NULL DEFAULT ''"
                    )
                )
            else:
                conn.execute(
                    text(
                        "ALTER TABLE players ADD COLUMN disambiguation_key "
                        "VARCHAR(32) DEFAULT ''"
                    )
                )
        if "display_name" not in cols:
            logger.info("players.display_name 컬럼 추가")
            conn.execute(text("ALTER TABLE players ADD COLUMN display_name VARCHAR(64)"))

    if _is_postgresql(active_engine):
        names = _unique_constraint_names(active_engine, "players")
        with active_engine.begin() as conn:
            if _OLD_UQ in names:
                logger.info("players 유니크 제약 %s 제거", _OLD_UQ)
                conn.execute(text(f"ALTER TABLE players DROP CONSTRAINT {_OLD_UQ}"))
            names = _unique_constraint_names(active_engine, "players")
            if _NEW_UQ not in names:
                logger.info("players 유니크 제약 %s 추가", _NEW_UQ)
                conn.execute(
                    text(
                        f"ALTER TABLE players ADD CONSTRAINT {_NEW_UQ} "
                        "UNIQUE (team_name, player_name, disambiguation_key)"
                    )
                )


def _add_player_id_column(active_engine: Engine, table: str) -> None:
    if "player_id" in _column_names(active_engine, table):
        return
    logger.info("%s.player_id 컬럼 추가", table)
    with active_engine.begin() as conn:
        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN player_id INTEGER"))


def _add_fk_if_missing(
    active_engine: Engine,
    table: str,
    constraint_name: str,
) -> None:
    if not _is_postgresql(active_engine):
        return
    insp = inspect(active_engine)
    fks = {fk["name"] for fk in insp.get_foreign_keys(table)}
    if constraint_name in fks:
        return
    logger.info("%s FK %s 추가", table, constraint_name)
    with active_engine.begin() as conn:
        conn.execute(
            text(
                f"ALTER TABLE {table} "
                f"ADD CONSTRAINT {constraint_name} "
                f"FOREIGN KEY (player_id) REFERENCES players (id)"
            )
        )


def _set_player_id_not_null(active_engine: Engine, table: str) -> None:
    if not _is_postgresql(active_engine):
        return
    if "player_id" not in _column_names(active_engine, table):
        return
    col = next(
        c for c in inspect(active_engine).get_columns(table) if c["name"] == "player_id"
    )
    if col.get("nullable") is False:
        return
    with active_engine.connect() as conn:
        nulls = conn.execute(
            text(f"SELECT COUNT(*) FROM {table} WHERE player_id IS NULL")
        ).scalar()
    if nulls and int(nulls) > 0:
        raise RuntimeError(f"{table}에 player_id NULL 행이 {nulls}건 있습니다")
    logger.info("%s.player_id NOT NULL 설정", table)
    with active_engine.begin() as conn:
        conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN player_id SET NOT NULL"))


def _seed_players_from_stats(session: Session) -> int:
    created = 0
    for model in (BattingStat, PitchingStat):
        rows = session.execute(
            select(model.player_name, model.team_name).distinct()
        ).all()
        for player_name, team_name in rows:
            before = session.execute(
                select(Player).where(
                    Player.team_name == team_name,
                    Player.player_name == player_name,
                    Player.disambiguation_key == "",
                )
            ).scalar_one_or_none()
            if before is None:
                created += 1
            get_or_create_player(session, player_name, team_name)
    return created


def backfill(active_engine: Engine | None = None) -> None:
    active_engine = active_engine or engine

    Base.metadata.create_all(bind=active_engine)
    _ensure_player_identity_columns(active_engine)

    for table in ("batting_stats", "pitching_stats"):
        if table in inspect(active_engine).get_table_names():
            _add_player_id_column(active_engine, table)

    session_factory = (
        SessionLocal
        if active_engine is engine
        else sessionmaker(autocommit=False, autoflush=False, bind=active_engine)
    )
    with session_factory() as session:
        created = _seed_players_from_stats(session)
        session.flush()

        pit_u, bat_u, bat_del = relink_stats_with_homonyms(session)
        role_u = refresh_primary_roles(session)
        session.commit()

    _add_fk_if_missing(active_engine, "batting_stats", _FK_BATTING)
    _add_fk_if_missing(active_engine, "pitching_stats", _FK_PITCHING)
    if "batting_stats" in inspect(active_engine).get_table_names():
        _set_player_id_not_null(active_engine, "batting_stats")
    if "pitching_stats" in inspect(active_engine).get_table_names():
        _set_player_id_not_null(active_engine, "pitching_stats")

    logger.info(
        "backfill 완료: 시드 선수 %s, pitching 연결 %s, batting 연결 %s, "
        "타자 동명이인 스킵 삭제 %s, primary_role 갱신 %s",
        created,
        pit_u,
        bat_u,
        bat_del,
        role_u,
    )


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        backfill()
    except Exception as exc:
        logger.error("%s", exc)
        sys.exit(1)


if __name__ == "__main__":
    main()