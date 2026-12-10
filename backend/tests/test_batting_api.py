from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_batting import import_csv
from app.database import Base, get_db
from app.models.player import Player  # noqa: F401
from app.main import app

CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "samsung_batting_stats_full_2024_2026.csv"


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

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_seasons(client: TestClient) -> None:
    resp = client.get("/api/batting/seasons")
    assert resp.status_code == 200
    seasons = resp.json()["seasons"]
    assert set(seasons) == {2024, 2025, 2026}


def test_stats_year_2025(client: TestClient) -> None:
    resp = client.get("/api/batting/stats?year=2025")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    assert body["items"][0]["player_name"]


def test_player_trends(client: TestClient) -> None:
    resp = client.get("/api/batting/players/%EA%B5%AC%EC%9E%90%EC%9A%B1/trends")
    assert resp.status_code == 200
    assert len(resp.json()["trends"]) >= 1