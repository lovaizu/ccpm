"""What a hearing makes of the work's flow, from the basic flow's stages in their order and the
word that each stage waits on."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

Flow = dict[str, Any]

BASIC = (
    "hearing",
    "requirements",
    "design",
    "development-and-tests",
    "refactoring",
    "uat",
    "inspection",
)
# The user neither tries nor reads what these make before the work goes on.
_UNWAITED = ("design", "development-and-tests", "refactoring")


def heard(flow: Flow | None, told: dict[str, Any] | None) -> Flow:
    """An aim opens the flow with the stages' names alone, as the line reaches the user in the
    language of the talk from the hearing's start, and a new target's hearing opens it anew once
    the flow before it ended. An aim gives the flow's stages only once the user agreed to its
    target and to them, so their coming is the word that the hearing waits on."""
    if told is None:
        if flow is None:
            raise Wrong(
                "the work has no flow yet; give the aim with its flow at the hearing, the hearing"
                " alone with the stages' names, as the work's steering begins as its hearing starts"
            )
        return flow
    names = copy.deepcopy(told["names"])
    if "stages" not in told:
        if flow is None or "at" not in flow:
            return {
                "stages": [{"stage": "hearing", "word": "awaited"}],
                "at": "hearing",
                "names": names,
            }
        return {**copy.deepcopy(flow), "names": names}
    if flow is None or not _hearing_open(flow):
        raise Wrong(
            "no hearing is open to take the flow's stages; once the flow has ended, open the new"
            " target's hearing first, with an aim whose flow gives the stages' names alone, then"
            " give the stages once the user agrees to them"
        )
    chosen = [{"stage": "hearing", "word": "given"}, *(_held(each) for each in _checked(told))]
    return {"stages": chosen, "at": "hearing", "names": names}


def standing(flow: Flow) -> dict[str, Any] | None:
    for each in flow["stages"]:
        if each["stage"] == flow.get("at"):
            return each
    return None


def _hearing_open(flow: Flow) -> bool:
    return flow.get("at") == "hearing" and flow["stages"][0].get("word") == "awaited"


def _checked(told: dict[str, Any]) -> list[dict[str, Any]]:
    last = BASIC.index("hearing")
    for each in told["stages"]:
        name = each["stage"]
        if BASIC.index(name) <= last:
            raise Wrong(
                f"the flow's stages name {name!r} where the basic flow can't take it; give the"
                " stages after the hearing, each once, in the basic flow's order: "
                + ", ".join(BASIC[1:])
            )
        if each.get("prototype") and name != "requirements":
            raise Wrong(
                f"the flow keeps a prototype in {name!r}; keep it only in the requirements, which"
                " make it with the architecture strategy"
            )
        last = BASIC.index(name)
    if all(each["stage"] != "uat" for each in told["stages"]):
        raise Wrong(
            "the flow's stages leave out 'uat', which every work takes; give it after the"
            " refactoring and before the inspection"
        )
    return told["stages"]


def _held(chosen: dict[str, Any]) -> dict[str, Any]:
    held: dict[str, Any] = {"stage": chosen["stage"]}
    if chosen["stage"] not in _UNWAITED:
        held["word"] = "awaited"
    if chosen.get("prototype"):
        held["prototype"] = True
    return held
