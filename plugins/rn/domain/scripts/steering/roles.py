"""Which role takes a task next in each stage of the flow, as the user agreed each stage's roles."""

from __future__ import annotations

from typing import Any


def first(stage: str, told: str | None) -> str:
    raise NotImplementedError("roles.first")


def ended(
    stage: str, task: dict[str, Any], role: str, result: dict[str, Any]
) -> dict[str, Any] | None:
    raise NotImplementedError("roles.ended")
