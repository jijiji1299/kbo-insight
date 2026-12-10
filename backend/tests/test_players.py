from pathlib import Path

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.database import Base
from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import PRIMARY_ROLE_TWO_WAY, Player
from app.services.player_service import refresh_primary_roles

ROOT = Path(__file__).resolve().parents[2]
BAT_CSV = ROOT / "data" / "samsung_batting_stats_full_2024_2026.csv"
PIT_CSV = ROOT / "data" / "samsung_pitching_stats_2024_2026.csv"


@pytest.fixture
def db_session() -> Session:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_batting(BAT_CSV, db_engine=engine)
    import_pitching(PIT_CSV, db_engine=engine)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    with SessionLocal() as session:
        refresh_primary_roles(session)
        session.commit()
    with SessionLocal() as session:
        yield session


def test_player_count_and_roles(db_session: Session) -> None:
    total = db_session.execute(select(func.count()).select_from(Player)).scalar_one()
    assert total == 92

    two_way = db_session.execute(
        select(func.count())
        .select_from(Player)
        .where(Player.primary_role == PRIMARY_ROLE_TWO_WAY)
    ).scalar_one()
    assert two_way == 13


def test_all_stats_linked_to_player(db_session: Session) -> None:
    bat_null = db_session.execute(
        select(func.count()).select_from(BattingStat).where(BattingStat.player_id.is_(None))
    ).scalar_one()
    pit_null = db_session.execute(
        select(func.count()).select_from(PitchingStat).where(PitchingStat.player_id.is_(None))
    ).scalar_one()
    assert bat_null == 0
    assert pit_null == 0


def test_player_name_matches_fk(db_session: Session) -> None:
    row = db_session.execute(
        select(BattingStat, Player)
        .join(Player, BattingStat.player_id == Player.id)
        .limit(1)
    ).first()
    assert row is not None
    stat, player = row
    assert stat.player_name == player.player_name
    assert stat.team_name == player.team_name