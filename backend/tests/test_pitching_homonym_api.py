from collections.abc import Generator
from pathlib import Path
from urllib.parse import quote

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_pitching import import_csv as import_pitching
from app.database import Base, get_db
from app.main import app
from app.models.player import Player  # noqa: F401
from app.services.player_service import refresh_primary_roles

CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "samsung_pitching_stats_2024_2026.csv"


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_pitching(CSV_PATH, db_engine=engine)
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


def test_leeseunghyun_ambiguous_name_returns_409(client: TestClient) -> None:
    resp = client.get("/api/pitching/players/%EC%9D%B4%EC%8A%B9%ED%98%84/stats")
    assert resp.status_code == 409
    body = resp.json()
    detail = body["detail"]
    assert detail["code"] == "player_ambiguous"
    assert len(detail["candidates"]) >= 2
    assert "선수 id 또는 표시 이름으로 조회하세요" not in str(detail)


def test_leeseunghyun_left_by_display_name_three_rows(client: TestClient) -> None:
    resp = client.get(f"/api/pitching/players/{quote('이승현(좌)')}/stats")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body) == 3
    assert body[0]["display_name"] == "이승현(좌)"


def test_leeseunghyun_left_by_player_id(client: TestClient) -> None:
    label_resp = client.get(f"/api/pitching/players/{quote('이승현(좌)')}/stats")
    pid = label_resp.json()[0]["player_id"]
    resp = client.get(f"/api/pitching/players/{pid}/stats")
    assert resp.status_code == 200
    assert len(resp.json()) == 3