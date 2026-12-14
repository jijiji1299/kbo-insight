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
from app.services.player_service import refresh_primary_roles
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


def test_power_scatter_samsung(client: TestClient) -> None:
    resp = client.get(
        "/api/batting/power-scatter?year=2025&team=삼성&min_pa_preset=100&per_team_limit=5"
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["season_year"] == 2025
    assert body["team_filter"] == "삼성"
    assert body["opponent_team"] is None
    assert len(body["items"]) <= 5
    if body["items"]:
        row = body["items"][0]
        assert row["team_name"] == "삼성"
        assert row["pa"] >= 100
        assert row["isop"] is not None
        assert row["gpa"] is not None


def test_power_scatter_all_with_opponent(client: TestClient) -> None:
    list_resp = client.get("/api/teams")
    assert list_resp.status_code == 200
    opponents = [t for t in list_resp.json()["teams"] if t != "삼성"]
    if not opponents:
        missing = client.get(
            "/api/batting/power-scatter?year=2025&team=all&opponent=기아&min_pa_preset=100"
        )
        assert missing.status_code == 422
        return

    opponent = opponents[0]
    resp = client.get(
        f"/api/batting/power-scatter?year=2025&team=all&opponent={opponent}"
        "&min_pa_preset=100&per_team_limit=5"
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["team_filter"] == "all"
    assert body["opponent_team"] == opponent
    teams = {row["team_name"] for row in body["items"]}
    assert teams.issubset({"삼성", opponent})


def test_power_scatter_unknown_team(client: TestClient) -> None:
    resp = client.get("/api/batting/power-scatter?year=2025&team=없는구단")
    assert resp.status_code == 422


def test_power_scatter_opponent_is_focus(client: TestClient) -> None:
    resp = client.get("/api/batting/power-scatter?year=2025&team=all&opponent=삼성")
    assert resp.status_code == 422