"""What the inception makes of the work's flow, from the basic flow's stages in their order."""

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
# Every other stage after the first ends with its last task, so that the work waits on no one.
_WAITED = "inspection"
_ALWAYS = ("architecture", "inspection")


def heard(flow: Flow | None, told: dict[str, Any] | None) -> Flow:
    """An aim opens the flow with the language of the talk alone, as the user sees where the work
    stands from its start. An aim gives the flow's stages only once the way of the
    work is settled, so their coming ends the inception. Once the flow has ended, they open it
    anew for the next target, as the way is settled with the user only as the work starts."""
    if told is None:
        if flow is None:
            raise Wrong(
                "the work has no flow yet; give the first aim with its flow, the language of the"
                " talk alone, as the user sees where the work stands from its start"
            )
        return flow
    spoken = {key: copy.deepcopy(told[key]) for key in ("language", "words") if key in told}
    if "stages" not in told:
        if flow is None or "at" not in flow:
            return {
                "stages": [{"stage": "inception", "word": "awaited"}],
                "at": "inception",
                **spoken,
            }
        # The words of a language that rn doesn't know go with that language.
        kept = {key: held for key, held in copy.deepcopy(flow).items() if key != "words"}
        return {**kept, **spoken}
    if flow is None or not (_inception_open(flow) or "at" not in flow):
        raise Wrong(
            "the inception is over, so the flow takes no stages; leave them out while it goes"
            " on, and at the work's start give the language alone first"
        )
    chosen = [{"stage": "inception", "word": "given"}, *(_held(each) for each in _checked(told))]
    return {"stages": chosen, "at": "inception", **spoken}


def standing(flow: Flow) -> dict[str, Any] | None:
    for each in flow["stages"]:
        if each["stage"] == flow.get("at"):
            return each
    return None


def takes(flow: Flow, stage: str) -> bool:
    """Any while the stages aren't settled yet, as the flow holds the inception alone."""
    names = [each["stage"] for each in flow["stages"]]
    return names == ["inception"] or stage in names


def _inception_open(flow: Flow) -> bool:
    return flow.get("at") == "inception" and flow["stages"][0].get("word") == "awaited"


def _checked(told: dict[str, Any]) -> list[dict[str, Any]]:
    last = BASIC.index("inception")
    for each in told["stages"]:
        name = each["stage"]
        if BASIC.index(name) <= last:
            raise Wrong(
                f"the flow's stages name {name!r} where the basic flow can't take it; give the"
                " stages after the inception, each once, in the basic flow's order: "
                + ", ".join(BASIC[1:])
            )
        last = BASIC.index(name)
    ends = (told["stages"][0]["stage"], told["stages"][-1]["stage"])
    if ends != _ALWAYS:
        raise Wrong(
            f"the flow's stages run from {ends[0]!r} to {ends[1]!r}; every work takes"
            " its architecture first, so that nothing is made before its design, and its inspection"
            " last"
        )
    return told["stages"]


def _held(chosen: dict[str, Any]) -> dict[str, Any]:
    held: dict[str, Any] = {"stage": chosen["stage"]}
    if chosen["stage"] == _WAITED:
        held["word"] = "awaited"
    return held
