"""How the line that tells the user where the work stands is built from its flow's words, the line
that each message of the orchestrator's carries as given."""

from __future__ import annotations

from steering.stages import Flow, standing

# The look of the line, which the user judges when they try the work (the architecture's S3).
_BETWEEN = " › "
_THEN = " — "


def told(flow: Flow) -> str:
    words = flow["words"]["stages"]
    at = flow.get("at")
    names: list[str] = []
    for each in flow["stages"]:
        name = each["stage"]
        names.append(f"[{words[name]}]" if name == at else words[name])
    return _BETWEEN.join(names) + _THEN + _waiting(flow)


def _waiting(flow: Flow) -> str:
    stage = standing(flow) or {}
    word = stage.get("word")
    # The hearing waits on the user's agreement from its start, as it hands nothing over first.
    if word == "handed" or (stage.get("stage") == "hearing" and word == "awaited"):
        return flow["words"]["waiting"][stage["stage"]]
    return flow["words"]["none"]
