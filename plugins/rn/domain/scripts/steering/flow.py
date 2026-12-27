"""Where the work stands in its flow, which moves one way only: on to the next stage, once nothing
is left to make or mend in the one it stands in and the word that stage waits on is given."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

from steering.record import Steering, unplanned
from steering.stages import Flow, standing

# The user's word follows the hand-over of what they try or read.
_MARKS: dict[tuple[str | None, str], str] = {
    ("awaited", "handed"): "handed",
    ("handed", "signed"): "given",
}


def staged(steering: Steering) -> Steering:
    """A mend found after its stage ended goes in the stage where the work stands, as the work
    never moves back."""
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    at = open_stage(flow)
    names = [each["stage"] for each in flow["stages"]]
    if names == ["hearing"]:
        _after_hearing(marked["tasks"])
        return marked
    for each in marked["tasks"]:
        stage = each.get("stage")
        if stage not in names:
            raise Wrong(
                f"task {each['id']} names the stage {stage!r}, which the flow where the work stands"
                f" doesn't take; give each task one of its stages: {', '.join(names[1:])}, by"
                " `steering plan` where an aim got this, as the planner alone changes a task"
            )
        if names.index(stage) < names.index(at):
            each["stage"] = at
    return marked


def open_stage(flow: Flow) -> str:
    at = flow.get("at")
    if at is None:
        raise Wrong(
            "the work's flow has ended, so no stage takes a task; open the new target's hearing"
            " with an aim whose flow gives the stages' names alone, as each target takes its own"
            " flow"
        )
    return at


def _after_hearing(tasks: list[dict[str, Any]]) -> None:
    """The user hasn't agreed to the stages yet, so each task may be of any after the hearing."""
    for each in tasks:
        if each["stage"] == "hearing":
            raise Wrong(
                f"task {each['id']} names the hearing, but the hearing is the orchestrator's"
                " alone; give the task a stage of the basic flow after it"
            )


def signed(steering: Steering, mark: str) -> Steering:
    marked = copy.deepcopy(steering)
    stage = standing(marked["flow"]) or {}
    name, word = stage.get("stage"), stage.get("word")
    after = _after(name, word, mark)
    if after is None:
        raise Wrong(
            f"the work stands where {mark!r} isn't the word it waits on ({_described(name, word)});"
            " mark handed once a stage's deliverables reach the user, signed on their word on"
            " them or on the inspection's pass, and give the hearing's agreement by the aim that"
            " gives the chosen flow"
        )
    stage["word"] = after
    return marked


def moved(steering: Steering) -> Steering:
    """Each write of the steering ends with it, so that whichever write meets the condition moves
    the work, and no part but steering decides where the work stands. While a fact isn't planned
    yet, a stage's tasks may be missing, so the work stays, as it never moves back."""
    marked = copy.deepcopy(steering)
    flow = marked["flow"]
    names = [each["stage"] for each in flow["stages"]]
    while not unplanned(marked) and _done(marked, flow):
        after = names.index(flow["at"]) + 1
        if after == len(names):
            del flow["at"]
        else:
            flow["at"] = names[after]
    return marked


def _after(name: str | None, word: str | None, mark: str) -> str | None:
    # The hearing's agreement comes with the aim that gives its stages, and the inspection hands
    # nothing over, so its pass follows its word awaited.
    if name == "hearing":
        return None
    if name == "inspection":
        return "given" if (word, mark) == ("awaited", "signed") else None
    return _MARKS.get((word, mark))


def _done(steering: Steering, flow: Flow) -> bool:
    stage = standing(flow)
    if stage is None or stage.get("word", "given") != "given":
        return False
    return all(each.get("stage") != stage["stage"] for each in steering["tasks"])


def _described(name: str | None, word: str | None) -> str:
    if name is None:
        return "its flow has ended"
    return f"in the {name}, its word {word}" if word else f"in the {name}, which waits on no word"
