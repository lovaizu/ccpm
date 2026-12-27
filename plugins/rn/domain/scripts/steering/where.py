from __future__ import annotations

from steering.stages import Flow

_BETWEEN_STAGES = " › "


def line(flow: Flow) -> str:
    names = flow["names"]
    at = flow.get("at")
    return _BETWEEN_STAGES.join(
        f"[{names[each['stage']]}]" if each["stage"] == at else names[each["stage"]]
        for each in flow["stages"]
    )
