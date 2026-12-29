from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

Flow = dict[str, Any]

BASIC = (
    "inception",
    "architecture",
    "construction",
    "refactoring",
    "inspection",
)
_ENDS_ON_A_WORD = "inspection"
_ALWAYS = ("architecture", "inspection")


def heard(flow: Flow | None, told: dict[str, Any] | None) -> Flow:
    if told is None:
        if flow is None:
            raise Wrong(
                "the work has no flow yet; give the first aim with its flow, the language of the"
                " talk alone, as the user sees where the work stands from its start"
            )
        return flow
    spoken = {key: copy.deepcopy(told[key]) for key in ("language", "words", "way") if key in told}
    if "phases" not in told:
        if flow is None or "at" not in flow:
            return {
                "phases": [{"phase": "inception", "word": "awaited"}],
                "at": "inception",
                **spoken,
            }
        kept = {key: held for key, held in copy.deepcopy(flow).items() if key != "words"}
        return {**kept, **spoken}
    if flow is None or not (_inception_open(flow) or "at" not in flow):
        raise Wrong(
            "the flow takes phases only while its inception is open: at the work's start give the"
            " language alone first, then the phases by a later aim, and once the inception is over"
            " leave them out while the work goes on"
        )
    chosen = [{"phase": "inception", "word": "given"}, *(_held(each) for each in _checked(told))]
    if _inception_open(flow) and "way" in flow:
        spoken = {"way": copy.deepcopy(flow["way"]), **spoken}
    return {"phases": chosen, "at": "inception", **spoken}


def standing(flow: Flow) -> dict[str, Any] | None:
    for each in flow["phases"]:
        if each["phase"] == flow.get("at"):
            return each
    return None


def takes(flow: Flow, phase: str) -> bool:
    names = [each["phase"] for each in flow["phases"]]
    return names == ["inception"] or phase in names


def _inception_open(flow: Flow) -> bool:
    return flow.get("at") == "inception" and flow["phases"][0].get("word") == "awaited"


def _checked(told: dict[str, Any]) -> list[dict[str, Any]]:
    last = BASIC.index("inception")
    for each in told["phases"]:
        name = each["phase"]
        if BASIC.index(name) <= last:
            raise Wrong(
                f"the flow's phases name {name!r} where the basic flow can't take it; give the"
                " phases after the inception, each once, in the basic flow's order: "
                + ", ".join(BASIC[1:])
            )
        last = BASIC.index(name)
    ends = (told["phases"][0]["phase"], told["phases"][-1]["phase"])
    if ends != _ALWAYS:
        raise Wrong(
            f"the flow's phases run from {ends[0]!r} to {ends[1]!r}; every work takes"
            " its architecture first, so that nothing is made before its design, and its inspection"
            " last"
        )
    return told["phases"]


def _held(chosen: dict[str, Any]) -> dict[str, Any]:
    held: dict[str, Any] = {"phase": chosen["phase"]}
    if chosen["phase"] == _ENDS_ON_A_WORD:
        held["word"] = "awaited"
    return held
