"""What a hearing makes of the work's flows, from the basic flow's six stages in their order and the
word that each stage waits on."""

from __future__ import annotations

from typing import Any

# One flow of the work, and the flow that an aim gives, each as `json.load` gives it in its schema's
# form.
Flow = dict[str, Any]


def heard(flows: list[Flow], told: dict[str, Any] | None) -> list[Flow]:
    """No flows is a work's start. An aim tells its flow only once the user agreed to its target and
    to the stages it takes, so that agreement is the word that the hearing waits on."""
    raise NotImplementedError("stages.heard")
