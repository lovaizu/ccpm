"""Where the work stands in its flow, which moves one way only: on to the next stage, once nothing
is left to make or mend in the one it stands in and the word that stage waits on is given."""

from __future__ import annotations

import copy

from fault import Wrong

from steering.record import Steering
from steering.stages import Flow, standing

# The word that each mark gives a stage, by the word it holds: the user's word follows the hand-over
# of what they try or read.
_MARKS: dict[tuple[str | None, str], str] = {
    ("awaited", "handed"): "handed",
    ("handed", "signed"): "given",
}


def staged(steering: Steering) -> None:
    """A mend found after its stage ended goes in the stage where the work stands, as the work
    never moves back."""
    flow = steering["flows"][-1]
    at = flow.get("at")
    if at is None:
        raise Wrong(
            "the work's flow has ended, so no stage takes a task; open the new target's hearing"
            " with an aim whose flow gives the line's words alone, as each target takes its own"
            " flow"
        )
    names = [each["stage"] for each in flow["stages"]]
    for each in steering["tasks"]:
        stage = each.get("stage")
        if names == ["hearing"]:
            raise Wrong(
                f"task {each['id']} is given while the work stands in a hearing whose stages the"
                " user hasn't agreed to yet, so no stage takes it; leave each task out of the aim"
                " that opens the hearing, as a task left out closes as canceled, and give the"
                " target's tasks with the stages that the user agrees to"
            )
        if stage not in names:
            raise Wrong(
                f"task {each['id']} names the stage {stage!r}, which the flow where the work stands"
                f" doesn't take; give each task one of its stages: {', '.join(names[1:])}"
            )
        if names.index(stage) < names.index(at):
            each["stage"] = at


def signed(steering: Steering, word: str) -> Steering:
    stage = standing(steering["flows"][-1]) or {}
    name, held = stage.get("stage"), stage.get("word")
    after = _after(name, held, word)
    if after is None:
        raise Wrong(
            f"the work stands where {word!r} isn't the word it waits on ({_standing(name, held)});"
            " mark handed once a stage's deliverables reach the user, signed on their word on"
            " them or on the inspection's pass, and give the hearing's agreement by the aim that"
            " gives the chosen flow"
        )
    marked = copy.deepcopy(steering)
    for each in marked["flows"][-1]["stages"]:
        if each["stage"] == name:
            each["word"] = after
    return marked


def moved(steering: Steering) -> Steering:
    """Each write of the steering ends with it, so that whichever write meets the condition moves
    the work, and no part but steering decides where the work stands."""
    marked = copy.deepcopy(steering)
    flow = marked["flows"][-1]
    names = [each["stage"] for each in flow["stages"]]
    while _done(marked, flow):
        after = names.index(flow["at"]) + 1
        if after == len(names):
            del flow["at"]
        else:
            flow["at"] = names[after]
    return marked


def _after(name: str | None, held: str | None, word: str) -> str | None:
    # The hearing's agreement comes with the aim that gives its stages, and the inspection hands
    # nothing over, so its pass follows its word awaited.
    if name == "hearing":
        return None
    if name == "inspection":
        return "given" if (held, word) == ("awaited", "signed") else None
    return _MARKS.get((held, word))


def _done(steering: Steering, flow: Flow) -> bool:
    stage = standing(flow)
    if stage is None or stage.get("word", "given") != "given":
        return False
    return all(each.get("stage") != stage["stage"] for each in steering["tasks"])


def _standing(name: str | None, word: str | None) -> str:
    if name is None:
        return "its flow has ended"
    return f"in the {name}, its word {word}" if word else f"in the {name}, which waits on no word"
