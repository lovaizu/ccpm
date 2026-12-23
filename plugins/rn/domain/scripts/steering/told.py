"""What the orchestrator is told that its aim ended, so that it sees at once what it didn't mean."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from steering.record import Steering
from steering.rounds import Stand


def ended(
    steering: Steering, closed: list[dict[str, Any]], stands: Mapping[str, Stand]
) -> list[str]:
    entries = {each["id"]: each.get("entry") for each in steering["tasks"]}
    return [
        *[f"closed task {each['id']} as {each['closed']}: {each['task']}" for each in closed],
        *[
            f"let go of {stand.under_way} of task {task}, which waited on its {stand.waits_on}"
            for task, stand in stands.items()
            if stand.waits_on is not None and entries.get(task) != stand.under_way
        ],
    ]
