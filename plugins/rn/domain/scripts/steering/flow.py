"""Where the work stands in its flow, which moves on to the next stage once nothing is left to make
or mend in the one it stands in, and past the inspection once it has passed. Only a new design takes
it back, to the architecture."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

from steering.designing import Steering
from steering.record import unplanned
from steering.stages import BASIC, Flow, standing


def staged(steering: Steering) -> Steering:
    """A mend found after its stage ended goes in the stage where the work stands, as a mend
    alone takes the work back to none."""
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    at = open_stage(flow)
    names = [each["stage"] for each in flow["stages"]]
    if names == ["inception"]:
        _after_inception(marked["tasks"])
        return marked
    for each in marked["tasks"]:
        stage = each.get("stage")
        if stage not in names:
            raise Wrong(
                f"task {each['id']} names the stage {stage!r}, which the flow where the work stands"
                f" doesn't take; give each task one of its stages: {', '.join(names[1:])}"
            )
        if names.index(stage) < names.index(at):
            each["stage"] = at
    return marked


def open_stage(flow: Flow) -> str:
    at = flow.get("at")
    if at is None:
        raise Wrong(
            "the work's flow has ended, so no stage takes a task; open it anew with an aim whose"
            " flow gives the stages that the next target takes"
        )
    return at


def _after_inception(tasks: list[dict[str, Any]]) -> None:
    """The stages aren't settled yet, so each task may be of any after the inception."""
    for each in tasks:
        if each["stage"] == "inception":
            raise Wrong(
                f"task {each['id']} names the inception, which is the orchestrator's alone;"
                " give the task a stage of the basic flow after it"
            )


def signed(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    stage = standing(marked["flow"]) or {}
    name, word = stage.get("stage"), stage.get("word")
    if (name, word) != ("inspection", "awaited"):
        stands = f"in the {name}" if name else "where its flow has ended"
        raise Wrong(
            f"only an inspection that awaits its pass is signed, and the work stands {stands};"
            " take what `steering due` prints first"
        )
    stage["word"] = "given"
    return marked


def moved(steering: Steering) -> Steering:
    """Each write of the steering ends with it, so that whichever write meets the condition moves
    the work, and no part but steering decides where the work stands. While a fact isn't planned
    yet, a stage's tasks may be missing, so the work stays. The purpose
    stage holds none, so once it's settled, the line shows the architect at work."""
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    names = [each["stage"] for each in flow["stages"]]
    while _done(marked, flow) and (not unplanned(marked) or flow["at"] == BASIC[0]):
        after = names.index(flow["at"]) + 1
        if after == len(names):
            del flow["at"]
        else:
            flow["at"] = names[after]
    return marked


def _done(steering: Steering, flow: Flow) -> bool:
    stage = standing(flow)
    if stage is None or stage.get("word", "given") != "given":
        return False
    return all(each.get("stage") != stage["stage"] for each in steering["tasks"])
