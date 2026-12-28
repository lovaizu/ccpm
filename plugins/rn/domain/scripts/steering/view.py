"""What the user sees in each message: where the work stands, what they do now, what runs and what
for, and what's left, in one form for every situation, built from the record so that no message
rests on an AI's memory."""

from __future__ import annotations

from typing import Any

from steering import designing, running
from steering.designing import Steering
from steering.phases import BASIC
from steering.record import unplanned
from steering.words import Words, of

# The look of the line, which the user judges when they try the work.
_BETWEEN = " › "


def message(steering: Steering) -> str:
    """The purpose comes last, and only once it's new, as what the user does now has to be seen
    first."""
    words = of(steering["flow"])
    proposed = _proposal(steering, words) if proposes(steering) else ""
    # One is asked at a time, so the others would come as a surprise.
    count = len(designing.undecided(steering))
    all_told = words["to_decide"].format(count) if count > 1 else ""
    asks = "\n\n".join(each for each in (proposed, steering.get("asks", ""), all_told) if each)
    parts = [
        _where(steering, words),
        _titled(words["for_you"], asks, words),
        _titled(words["in_progress"], _list(running.shown(steering, words)), words),
        f"**{words['left']}:** {_left(steering, words)}",
    ]
    if "untold" in steering and not proposed:
        purpose = steering["purpose"]
        parts.append(
            f"**{words['purpose']}:** {purpose['what']}\n\n**{words['intent']}:** {purpose['why']}"
        )
    return "\n\n".join(parts) + "\n"


def proposes(steering: Steering) -> bool:
    """The user is asked to agree until an aim gives the phases that their agreement settles."""
    flow = steering["flow"]
    return flow.get("at") == "inception" and "way" in flow and "purpose" in steering


def _proposal(steering: Steering, words: Words) -> str:
    purpose, way = steering["purpose"], steering["flow"]["way"]
    said = (
        (words["purpose"], purpose["what"]),
        (words["intent"], purpose["why"]),
        (words["way"], way["what"]),
        (words["because"], way["why"]),
    )
    return "\n".join([words["agree"], *(f"- **{name}:** {each}" for name, each in said)])


def _where(steering: Steering, words: Words) -> str:
    flow = steering["flow"]
    taken = [each["phase"] for each in flow["phases"]]
    # The merge that an ended flow awaits is still the inspection's to the user.
    now = {flow.get("at", BASIC[-1]), *_running(steering)}
    # What the work skips is known only once its phases are settled.
    settled = len(taken) > 1
    if not settled and "way" in flow:
        without = flow["way"].get("without", [])
        taken, settled = [each for each in BASIC if each not in without], True
    line = _BETWEEN.join(_said(each, words, not settled or each in taken, now) for each in BASIC)
    return "\n".join([line, *(words["phases"][each]["says"] for each in BASIC if each in now)])


def _running(steering: Steering) -> set[str]:
    of_rn = {
        "architect": "architecture",
        "inspector": "inspection",
        "acceptance-tester": "inspection",
    }
    phases = {**of_rn, **{each["id"]: each["phase"] for each in steering["tasks"]}}
    named = {each["part"]: each["phase"] for each in steering.get("running", []) if "phase" in each}
    phases.update(named)
    return {phases[each] for each in running.ids(steering) if each in phases}


def _said(phase: str, words: Words, taken: bool, now: set[str]) -> str:
    name = words["phases"][phase]["name"]
    if phase in now:
        return f"**[{name}]**"
    return name if taken else f"{name} ({words['left_out']})"


def _titled(title: str, body: str, words: Words) -> str:
    return f"**{title}**\n{body}" if body else f"**{title}:** {words['nothing']}"


def _list(parts: list[dict[str, Any]]) -> str:
    return "\n".join(
        f"- {each['name']}: {each['for']}" if "for" in each else f"- {each['name']}"
        for each in parts
    )


def _left(steering: Steering, words: Words) -> str:
    tasks, open_plan = {each["id"] for each in steering["tasks"]}, unplanned(steering)
    if not tasks and (open_plan or steering["flow"].get("at") in BASIC[:2]):
        return words["not_divided"]
    # A task left coarse stands for more than one, so the count isn't the whole.
    coarse = any("coarse" in each for each in steering["tasks"])
    said = words["count_so_far" if coarse else "count"].format(
        len(tasks | set(running.ids(steering)))
    )
    # What the last plan waited for may be over once something new waits for the next.
    waits = "" if open_plan else " ".join(steering.get("end", "").split())
    return f"{said} ({waits})" if tasks and waits else said
