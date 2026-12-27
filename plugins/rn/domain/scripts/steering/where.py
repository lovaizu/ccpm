"""How the line that tells the user where the work stands is built from its stages' names, the line
that each message of the orchestrator's carries as given."""

from __future__ import annotations

from steering.stages import BASIC, Flow

# The look of the line, which the user judges when they try the work.
_BETWEEN = " › "


def line(flow: Flow) -> str:
    names = flow["names"]
    at = flow.get("at")
    taken = [each["stage"] for each in flow["stages"]]
    # So that the user notices a stage that the work skips, once its stages are settled.
    shown = BASIC if len(taken) > 1 else taken
    return _BETWEEN.join(_said(each, names, each in taken, each == at) for each in shown)


def _said(stage: str, names: dict[str, str], taken: bool, standing: bool) -> str:
    if standing:
        return f"[{names[stage]}]"
    return names[stage] if taken else f"{names[stage]} ({names['left-out']})"
