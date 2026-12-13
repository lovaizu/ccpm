"""How the line that tells the user where the work stands is built from its stages' names, the line
that each message of the orchestrator's carries as given."""

from __future__ import annotations

from steering.stages import Flow

# The look of the line, which the user judges when they try the work (the architecture's S3).
_BETWEEN = " › "


def line(flow: Flow) -> str:
    names = flow["names"]
    at = flow.get("at")
    return _BETWEEN.join(
        f"[{names[each['stage']]}]" if each["stage"] == at else names[each["stage"]]
        for each in flow["stages"]
    )
