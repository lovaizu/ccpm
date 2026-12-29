from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

from steering.designing import Steering
from steering.pending import unplanned
from steering.phases import BASIC, Flow, standing


def phased(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    at = open_phase(flow)
    names = [each["phase"] for each in flow["phases"]]
    if names == ["inception"]:
        _after_inception(marked["tasks"])
        return marked
    for each in marked["tasks"]:
        phase = each.get("phase")
        if phase not in names:
            raise Wrong(
                f"task {each['id']} names the phase {phase!r}, which the flow where the work stands"
                f" doesn't take; give each task one of its phases: {', '.join(names[1:])}"
            )
        if names.index(phase) < names.index(at):
            each["phase"] = at
    return marked


def open_phase(flow: Flow) -> str:
    at = flow.get("at")
    if at is None:
        raise Wrong(
            "the work's flow has ended, so no phase takes a task; open it anew with an aim whose"
            " flow gives the phases that the next target takes"
        )
    return at


def _after_inception(tasks: list[dict[str, Any]]) -> None:
    for each in tasks:
        if each["phase"] == "inception":
            raise Wrong(
                f"task {each['id']} names the inception, which is the orchestrator's alone;"
                " give the task a phase of the basic flow after it"
            )


def signed(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    phase = standing(marked["flow"]) or {}
    name, word = phase.get("phase"), phase.get("word")
    if (name, word) != ("inspection", "awaited"):
        stands = f"in the {name}" if name else "where its flow has ended"
        raise Wrong(
            f"only an inspection that awaits its pass is signed, and the work stands {stands};"
            " take what `steering due` prints first"
        )
    phase["word"] = "given"
    return marked


def inspected_again(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    if "at" not in marked["flow"]:
        last = marked["flow"]["phases"][-1]
        last["word"] = "awaited"
        marked["flow"]["at"] = last["phase"]
    return marked


def advanced(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    names = [each["phase"] for each in flow["phases"]]
    while _done(marked, flow) and (not unplanned(marked) or flow["at"] == BASIC[0]):
        after = names.index(flow["at"]) + 1
        if after == len(names):
            del flow["at"]
        else:
            flow["at"] = names[after]
    return marked


def _done(steering: Steering, flow: Flow) -> bool:
    phase = standing(flow)
    if phase is None or phase.get("word", "given") != "given":
        return False
    return all(each.get("phase") != phase["phase"] for each in steering["tasks"])
