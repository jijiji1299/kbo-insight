from pathlib import Path

import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.database import Base
from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import Player
from app.services.player_service import refresh_primary_roles

ROOT = Path(__file__).resolve().parents[2]
BAT_CSV = ROOT / "data" / "samsung_batting_stats_full_2024_2026.csv"
PIT_CSV = ROOT / "data" / "samsung_pitching_stats_2024_2026.csv"

PITCHER_RANKS = {2024: 7, 2025: 14, 2026: 6}
BATTER_RANKS = {2024: 21, 2025: 14, 2026: 25}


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


def test_kimtaehoon_two_players(db_session: Session) -> None:
    rows = db_session.execute(
        select(Player)
        .where(Player.player_name == "김태훈")
        .order_by(Player.disambiguation_key)
    ).scalars().all()
    assert len(rows) == 2
    assert {p.disambiguation_key for p in rows} == {"batter", "pitcher"}


def test_pitching_stats_on_pitcher_only(db_session: Session) -> None:
    players = {
        p.disambiguation_key: p
        for p in db_session.execute(
            select(Player).where(Player.player_name == "김태훈")
        ).scalars().all()
    }
    pitcher = players["pitcher"]
    stats = db_session.execute(
        select(PitchingStat)
        .where(PitchingStat.player_id == pitcher.id)
        .order_by(PitchingStat.season_year)
    ).scalars().all()
    assert len(stats) == 3
    for stat in stats:
        assert PITCHER_RANKS[stat.season_year] == stat.era_rank


def test_batting_stats_on_batter_only(db_session: Session) -> None:
    players = {
        p.disambiguation_key: p
        for p in db_session.execute(
            select(Player).where(Player.player_name == "김태훈")
        ).scalars().all()
    }
    batter = players["batter"]
    stats = db_session.execute(
        select(BattingStat)
        .where(BattingStat.player_id == batter.id)
        .order_by(BattingStat.season_year)
    ).scalars().all()
    assert len(stats) == 3
    for stat in stats:
        assert BATTER_RANKS[stat.season_year] == stat.avg_rank
        assert stat.pa > 0


def test_no_dummy_batting_rows_for_kimtaehoon(db_session: Session) -> None:
    rows = db_session.execute(
        select(BattingStat).where(BattingStat.player_name == "김태훈")
    ).scalars().all()
    assert len(rows) == 3
    assert all(s.pa > 0 for s in rows)