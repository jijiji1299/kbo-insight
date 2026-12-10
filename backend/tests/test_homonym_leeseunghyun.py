from pathlib import Path

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.database import Base
from app.models.pitching_stat import PitchingStat
from app.models.player import Player
from app.services.player_service import refresh_primary_roles

ROOT = Path(__file__).resolve().parents[2]
BAT_CSV = ROOT / "data" / "samsung_batting_stats_full_2024_2026.csv"
PIT_CSV = ROOT / "data" / "samsung_pitching_stats_2024_2026.csv"

LEFT_RANKS = {2024: 11, 2025: 22, 2026: 22}
RIGHT_RANKS = {2024: 13, 2025: 23, 2026: 21}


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


def test_leeseunghyun_two_players(db_session: Session) -> None:
    rows = db_session.execute(
        select(Player)
        .where(Player.player_name == "이승현")
        .order_by(Player.disambiguation_key)
    ).scalars().all()
    assert len(rows) == 2
    names = {p.display_name for p in rows}
    assert names == {"이승현(좌)", "이승현(우)"}


def test_pitching_stats_split_by_rank(db_session: Session) -> None:
    players = {
        p.disambiguation_key: p
        for p in db_session.execute(
            select(Player).where(Player.player_name == "이승현")
        ).scalars().all()
    }
    assert set(players) == {"left", "right"}

    for key, ranks in (("left", LEFT_RANKS), ("right", RIGHT_RANKS)):
        player = players[key]
        stats = db_session.execute(
            select(PitchingStat)
            .where(PitchingStat.player_id == player.id)
            .order_by(PitchingStat.season_year)
        ).scalars().all()
        assert len(stats) == 3
        for stat in stats:
            assert ranks[stat.season_year] == stat.era_rank


def test_total_player_count(db_session: Session) -> None:
    total = db_session.execute(select(func.count()).select_from(Player)).scalar_one()
    assert total == 92