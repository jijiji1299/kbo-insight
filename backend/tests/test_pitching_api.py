from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_pitching import import_csv
from app.database import Base, get_db
from app.models.player import Player  # noqa: F401
from app.services.player_service import refresh_primary_roles
from app.main import app
from app.models.pitching_stat import PitchingStat

CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "samsung_pitching_stats_2024_2026.csv"


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_csv(CSV_PATH, db_engine=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    with TestingSession() as session:
        refresh_primary_roles(session)
        session.commit()

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_pitching_seasons(client: TestClient) -> None:
    resp = client.get("/api/pitching/seasons")
    assert resp.status_code == 200
    assert set(resp.json()["seasons"]) == {2024, 2025, 2026}


def test_pitching_leaderboard_2025(client: TestClient) -> None:
    resp = client.get("/api/pitching/leaderboard?year=2025&metric=so&limit=3")
    assert resp.status_code == 200
    assert len(resp.json()["items"]) == 3


def test_ip_one_third_imported(client: TestClient, TestingSession=None) -> None:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_csv(CSV_PATH, db_engine=engine)
    with sessionmaker(bind=engine)() as session:
        row = session.execute(
            select(PitchingStat).where(PitchingStat.player_name == "장필준")
        ).scalar_one_or_none()
        assert row is not None
        assert row.ip is not None
        assert float(row.ip) == pytest.approx(1 / 3, rel=1e-3)