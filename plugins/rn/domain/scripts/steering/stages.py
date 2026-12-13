"""What a hearing makes of the work's flows, from the basic flow's six stages in their order and the
word that each stage waits on."""

from __future__ import annotations

from typing import Any

# One flow of the work, and the flow that an aim gives, each as `json.load` gives it in its schema's
# form.
Flow = dict[str, Any]


def heard(flows: list[Flow], told: dict[str, Any] | None) -> list[Flow]:
    """No flows is a work's start, and words alone told to a flow agreed at its hearing are a new
    target's hearing starting, which opens a flow of its own, as each target takes one. An aim
    tells its flow's stages only once the user agreed to its target and to them, so that agreement
    is the word that the hearing waits on, and the line's words whenever the talk settles them, as
    the line reaches the user in the language of the talk from the hearing's start."""
    raise NotImplementedError("stages.heard")
