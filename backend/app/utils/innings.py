from __future__ import annotations

from decimal import Decimal, InvalidOperation


def parse_innings_pitched(raw: str) -> Decimal | None:
    """야구 IP 표기(예: `64 1/3`, `1/3`, `22`) → 십진 이닝."""
    text = raw.strip()
    if text in ("", "-"):
        return None

    try:
        if " " in text:
            whole_str, frac_str = text.split(" ", 1)
            if "/" in frac_str:
                num_s, den_s = frac_str.split("/", 1)
                frac = Decimal(num_s) / Decimal(den_s)
            else:
                frac = Decimal(frac_str)
            whole = Decimal(whole_str) if whole_str else Decimal(0)
            return whole + frac

        if "/" in text:
            num_s, den_s = text.split("/", 1)
            return Decimal(num_s) / Decimal(den_s)

        return Decimal(text)
    except (InvalidOperation, ValueError, ZeroDivisionError):
        return None