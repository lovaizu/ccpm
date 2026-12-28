from __future__ import annotations

from typing import Any


def aimed(opportunities: list[dict[str, Any]]) -> dict[str, Any] | None:
    return next((each for each in solutions(opportunities) if each.get("target")), None)


def solutions(opportunities: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for each in opportunities or []:
        found += each.get("solutions", []) + solutions(each.get("children"))
    return found
