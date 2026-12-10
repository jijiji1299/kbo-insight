from decimal import Decimal

from app.utils.innings import parse_innings_pitched


def test_parse_ip_fraction_only() -> None:
    assert parse_innings_pitched("1/3") == Decimal("1") / Decimal("3")


def test_parse_ip_whole_and_thirds() -> None:
    assert parse_innings_pitched("4 1/3") == Decimal("4") + Decimal("1") / Decimal("3")
    assert parse_innings_pitched("64 1/3") == Decimal("64") + Decimal("1") / Decimal("3")


def test_parse_ip_whole() -> None:
    assert parse_innings_pitched("22") == Decimal("22")


def test_parse_ip_missing() -> None:
    assert parse_innings_pitched("-") is None
    assert parse_innings_pitched("") is None