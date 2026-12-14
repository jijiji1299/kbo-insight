from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_batting import import_csv as import_batting
from app.commands.import_pitching import import_csv as import_pitching
from app.database import Base, get_db
from app.main import app
from app.models.player import Player  # noqa: F401
from app.services.player_service import refresh_primary_roles

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_batting(ROOT / "data" / "samsung_batting_stats_full_2024_2026.csv", db_engine=engine)
    import_pitching(ROOT / "data" / "samsung_pitching_stats_2024_2026.csv", db_engine=engine)
    import_batting(ROOT / "data" / "kia_batting_stats_2024_2026.csv", db_engine=engine)
    import_pitching(ROOT / "data" / "kia_pitching_stats_2024_2026.csv", db_engine=engine)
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


def test_list_teams(client: TestClient) -> None:
    resp = client.get("/api/teams")
    assert resp.status_code == 200
    teams = set(resp.json()["teams"])
    assert teams == {"삼성", "기아"}


def test_compare_overview(client: TestClient) -> None:
    resp = client.get("/api/teams/compare/overview?year=2025")
    assert resp.status_code == 200
    body = resp.json()
    assert body["focus_team"] == "삼성"
    assert body["opponent_team"] == "기아"
    assert body["focus"]["batting"]["team_slg"] is not None
    assert body["opponent"]["pitching"]["team_era"] is not None


def test_batting_summary_team_param(client: TestClient) -> None:
    resp = client.get("/api/batting/summary?year=2025&team=기아")
    assert resp.status_code == 200
    assert resp.json()["team_name"] == "기아"
    assert resp.json()["team_slg"] is not None


def test_compare_trends(client: TestClient) -> None:
    resp = client.get("/api/teams/compare/trends?opponent=기아")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["points"]) >= 1
    assert body["focus_team"] == "삼성"
    assert body["opponent_team"] == "기아"


def test_compare_insights_top_five(client: TestClient) -> None:
    resp = client.get("/api/teams/compare/insights?year=2025&min_ab=100&top_n=5")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["top_batters_focus"]) <= 5
    assert len(body["top_batters_opponent"]) <= 5
    assert body["top_batter_overall"] is not None


def test_batting_compare_cross_team(client: TestClient) -> None:
    resp = client.get("/api/batting/compare?year=2025&players=구자욱,김도영")
    assert resp.status_code == 200
    body = resp.json()
    assert body["season_year"] == 2025
    assert len(body["players"]) == 2
    teams = {p["team_name"] for p in body["players"]}
    assert teams == {"삼성", "기아"}


def test_pitching_compare_cross_team(client: TestClient) -> None:
    resp = client.get("/api/pitching/compare?year=2025&players=원태인,네일")
    assert resp.status_code == 200
    body = resp.json()
    assert body["season_year"] == 2025
    assert len(body["players"]) == 2
    teams = {p["team_name"] for p in body["players"]}
    assert teams == {"삼성", "기아"}