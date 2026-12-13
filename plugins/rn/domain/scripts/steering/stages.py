"""What a hearing makes of the work's flows, from the basic flow's six stages in their order and the
word that each stage waits on."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

# One flow of the work, and the flow that an aim gives, each as `json.load` gives it in its schema's
# form.
Flow = dict[str, Any]

# The basic flow, in its order (the architecture's P8.1).
_BASIC = (
    "hearing",
    "requirements",
    "design",
    "development-and-tests",
    "refactoring",
    "inspection",
)
# The stages whose word the user gives only where they chose to see what the stage makes (P9.2).
_SEEN_ONLY = ("design", "refactoring")


def heard(flows: list[Flow], told: dict[str, Any] | None) -> list[Flow]:
    """Each target takes a flow of its own, which an aim opens with the line's words alone, as the
    line reaches the user in the language of the talk from the hearing's start. An aim gives the
    flow's stages only once the user agreed to its target and to them, so their coming is the word
    that the hearing waits on."""
    if told is None:
        if not flows:
            raise Wrong(
                "the work has no flow yet; give the aim with its flow at the hearing, the hearing"
                " alone with the line's words, as the work's steering begins as its hearing starts"
            )
        return flows
    hearing_open = bool(flows) and _hearing_open(flows[-1])
    if "stages" not in told:
        opened = {
            "stages": [{"stage": "hearing", "word": "awaited"}],
            "at": "hearing",
            "words": copy.deepcopy(told["words"]),
        }
        kept = flows[:-1] if hearing_open else flows
        return [*kept, opened]
    if not hearing_open:
        raise Wrong(
            "no hearing is open to take the flow's stages; open the new target's hearing first,"
            " with an aim whose flow gives the line's words alone, then give the stages once the"
            " user agrees to them"
        )
    chosen = [{"stage": "hearing", "word": "given"}, *(_held(each) for each in _checked(told))]
    agreed = {"stages": chosen, "at": "hearing", "words": copy.deepcopy(told["words"])}
    return [*flows[:-1], agreed]


def current_flow(steering: dict[str, Any]) -> Flow:
    # A new target's flow comes after the one it left, which stays as it stood.
    return steering["flows"][-1]


def standing(flow: Flow) -> dict[str, Any] | None:
    for each in flow["stages"]:
        if each["stage"] == flow.get("at"):
            return each
    return None


def _hearing_open(flow: Flow) -> bool:
    return flow.get("at") == "hearing" and flow["stages"][0].get("word") == "awaited"


def _checked(told: dict[str, Any]) -> list[dict[str, Any]]:
    last = _BASIC.index("hearing")
    for each in told["stages"]:
        name = each["stage"]
        if _BASIC.index(name) <= last:
            raise Wrong(
                f"the flow's stages name {name!r} where the basic flow can't take it; give the"
                " stages after the hearing, each once, in the basic flow's order: "
                + ", ".join(_BASIC[1:])
            )
        if each.get("seen") and name not in _SEEN_ONLY:
            raise Wrong(
                f"the flow says seen of {name!r}; say it only of the design or the refactoring,"
                " where the user chooses whether to see what the stage makes"
            )
        if each.get("prototype") and name != "requirements":
            raise Wrong(
                f"the flow keeps a prototype in {name!r}; keep it only in the requirements, which"
                " make it with the architecture"
            )
        last = _BASIC.index(name)
    return told["stages"]


def _held(chosen: dict[str, Any]) -> dict[str, Any]:
    held: dict[str, Any] = {"stage": chosen["stage"]}
    if chosen["stage"] not in _SEEN_ONLY or chosen.get("seen"):
        held["word"] = "awaited"
    if chosen.get("prototype"):
        held["prototype"] = True
    return held
