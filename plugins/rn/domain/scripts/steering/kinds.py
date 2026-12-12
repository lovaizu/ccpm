"""Which kinds' best practices a task's role is given, by the stage that the task belongs to."""

from __future__ import annotations

from typing import Any

from steering.stages import Flow


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    raise NotImplementedError("kinds.given")
