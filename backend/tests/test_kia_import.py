from pathlib import Path

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.commands.import_all import import_all_teams
from app.config import get_settings
from app.database import Base
from app.models.batting_stat import BattingStat
from app.models.pitching_stat import PitchingStat
from app.models.player import PRIMARY_ROLE_BATTER, PRIMARY_ROLE_PITCHER, Player
from app.services.team_service import clear_team_cache

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend"


@pytest.fixture
def db_session(monkeypatch: pytest.MonkeyPatch) -> Session:
    monkeypatch.setenv("IMPORT_TEAM_NAMES", "삼성,기아,KT")
    get_settings.cache_clear()
    clear_team_cache()

    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    import_all_teams(reset=True, cwd=BACKEND, db_engine=engine)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    with SessionLocal() as session:
        yield session


def test_kia_team_name_normalized(db_session: Session) -> None:
    kia_rows = db_session.execute(
        select(func.count())
        .select_from(BattingStat)
        .where(BattingStat.team_name == "기아")
    ).scalar_one()
    assert kia_rows == 108
    raw_kia = db_session.execute(
        select(func.count()).select_from(BattingStat).where(BattingStat.team_name == "KIA")
    ).scalar_one()
    assert raw_kia == 0


def test_kt_batting_pitching_row_counts(db_session: Session) -> None:
    kt_bat = db_session.execute(
        select(func.count())
        .select_from(BattingStat)
        .where(BattingStat.team_name == "KT")
    ).scalar_one()
    kt_pit = db_session.execute(
        select(func.count())
        .select_from(PitchingStat)
        .where(PitchingStat.team_name == "KT")
    ).scalar_one()
    assert kt_bat == 122
    assert kt_pit == 79


def test_transfer_player_single_id(db_session: Session) -> None:
    for name, current_team in (
        ("최형우", "삼성"),
        ("임기영", "삼성"),
        ("최원준", "KT"),
        ("이호연", "기아"),
        ("한승택", "KT"),
    ):
        players = list(
            db_session.execute(select(Player).where(Player.player_name == name)).scalars()
        )
        assert len(players) == 1, name
        assert players[0].team_name == current_team, name

    choi_id = db_session.execute(
        select(Player.id).where(Player.player_name == "최형우")
    ).scalar_one()
    choi_teams = (
        db_session.execute(
            select(BattingStat.team_name)
            .where(BattingStat.player_id == choi_id)
            .distinct()
        )
        .scalars()
        .all()
    )
    assert set(choi_teams) == {"기아", "삼성"}

    lim_id = db_session.execute(
        select(Player.id).where(Player.player_name == "임기영")
    ).scalar_one()
    lim_teams = (
        db_session.execute(
            select(PitchingStat.team_name)
            .where(PitchingStat.player_id == lim_id)
            .distinct()
        )
        .scalars()
        .all()
    )
    assert set(lim_teams) == {"기아", "삼성"}

    choi_won_id = db_session.execute(
        select(Player.id).where(Player.player_name == "최원준")
    ).scalar_one()
    choi_won_teams = (
        db_session.execute(
            select(BattingStat.team_name)
            .where(BattingStat.player_id == choi_won_id)
            .distinct()
        )
        .scalars()
        .all()
    )
    assert set(choi_won_teams) == {"기아", "KT"}

    lee_ho_id = db_session.execute(
        select(Player.id).where(Player.player_name == "이호연")
    ).scalar_one()
    lee_ho_teams = (
        db_session.execute(
            select(BattingStat.team_name)
            .where(BattingStat.player_id == lee_ho_id)
            .distinct()
        )
        .scalars()
        .all()
    )
    assert set(lee_ho_teams) == {"기아", "KT"}

    han_teams = (
        db_session.execute(
            select(BattingStat.team_name)
            .where(
                BattingStat.player_id
                == db_session.execute(
                    select(Player.id).where(Player.player_name == "한승택")
                ).scalar_one()
            )
            .distinct()
        )
        .scalars()
        .all()
    )
    assert set(han_teams) == {"기아", "KT"}


def test_canonical_roles_not_two_way(db_session: Session) -> None:
    kim = db_session.execute(
        select(Player).where(
            Player.player_name == "김기훈",
            Player.team_name == "기아",
        )
    ).scalar_one()
    assert kim.primary_role == PRIMARY_ROLE_PITCHER

    park = db_session.execute(
        select(Player).where(
            Player.player_name == "박정우",
            Player.team_name == "기아",
        )
    ).scalar_one()
    assert park.primary_role == PRIMARY_ROLE_BATTER

    kang = db_session.execute(
        select(Player).where(
            Player.player_name == "강백호",
            Player.team_name == "KT",
        )
    ).scalar_one()
    assert kang.primary_role == PRIMARY_ROLE_BATTER

    two_way_kia = db_session.execute(
        select(func.count())
        .select_from(Player)
        .where(Player.team_name == "기아", Player.primary_role == "two_way")
    ).scalar_one()
    assert two_way_kia == 0


def test_all_kia_stats_have_player_id(db_session: Session) -> None:
    bat_null = db_session.execute(
        select(func.count())
        .select_from(BattingStat)
        .where(BattingStat.team_name == "기아", BattingStat.player_id.is_(None))
    ).scalar_one()
    pit_null = db_session.execute(
        select(func.count())
        .select_from(PitchingStat)
        .where(PitchingStat.team_name == "기아", PitchingStat.player_id.is_(None))
    ).scalar_one()
    assert bat_null == 0
    assert pit_null == 0


def test_all_kt_stats_have_player_id(db_session: Session) -> None:
    bat_null = db_session.execute(
        select(func.count())
        .select_from(BattingStat)
        .where(BattingStat.team_name == "KT", BattingStat.player_id.is_(None))
    ).scalar_one()
    pit_null = db_session.execute(
        select(func.count())
        .select_from(PitchingStat)
        .where(PitchingStat.team_name == "KT", PitchingStat.player_id.is_(None))
    ).scalar_one()
    assert bat_null == 0
    assert pit_null == 0