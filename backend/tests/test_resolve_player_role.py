from collections.abc import Generator

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.models.player import PRIMARY_ROLE_BATTER, PRIMARY_ROLE_PITCHER, Player
from app.services.player_service import resolve_player_id

FORBIDDEN_AMBIGUOUS_SUBSTR = "선수 id 또는 표시 이름으로 조회하세요"


@pytest.fixture
def session() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSession()
    db.add(
        Player(
            player_name="김현수",
            team_name="KT",
            disambiguation_key="",
            primary_role=PRIMARY_ROLE_BATTER,
        )
    )
    db.add(
        Player(
            player_name="김현수",
            team_name="기아",
            disambiguation_key="",
            primary_role=PRIMARY_ROLE_PITCHER,
        )
    )
    db.commit()
    yield db
    db.close()


def test_same_name_different_role_resolves_per_stat_kind(session: Session) -> None:
    batter = session.execute(
        select(Player).where(Player.player_name == "김현수", Player.team_name == "KT")
    ).scalar_one()
    pitcher = session.execute(
        select(Player).where(Player.player_name == "김현수", Player.team_name == "기아")
    ).scalar_one()

    assert resolve_player_id(session, "김현수", stat_kind="batting") == batter.id
    assert resolve_player_id(session, "김현수", stat_kind="pitching") == pitcher.id


def test_ambiguous_detail_never_uses_legacy_message(session: Session) -> None:
    session.add(
        Player(
            player_name="이승현",
            team_name="삼성",
            disambiguation_key="left",
            display_name="이승현(좌)",
            primary_role=PRIMARY_ROLE_PITCHER,
        )
    )
    session.add(
        Player(
            player_name="이승현",
            team_name="삼성",
            disambiguation_key="right",
            display_name="이승현(우)",
            primary_role=PRIMARY_ROLE_PITCHER,
        )
    )
    session.commit()

    with pytest.raises(HTTPException) as exc_info:
        resolve_player_id(session, "이승현", stat_kind="pitching")
    assert exc_info.value.status_code == 409
    detail = exc_info.value.detail
    assert isinstance(detail, dict)
    assert detail.get("code") == "player_ambiguous"
    assert len(detail.get("candidates", [])) == 2
    assert FORBIDDEN_AMBIGUOUS_SUBSTR not in str(detail)