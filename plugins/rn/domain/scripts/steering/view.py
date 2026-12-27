"""What the user sees in each message: where the work stands, what they do now, what runs and what
for, and what's left, in one form for every situation, built from the record so that no message
rests on an AI's memory."""

from __future__ import annotations

from typing import Any

from steering import running
from steering.designing import Steering
from steering.record import unplanned
from steering.stages import BASIC, Flow
from steering.words import Words, of

# The look of the line, which the user judges when they try the work.
_BETWEEN = " › "


def message(steering: Steering) -> str:
    """The purpose comes last, and only once it's new, as what the user does now has to be seen
    first."""
    words = of(steering["flow"])
    parts = [
        _where(steering["flow"], words),
        _titled(words["for_you"], steering.get("asks", ""), words),
        _titled(words["in_progress"], _list(running.shown(steering, words)), words),
        f"**{words['left']}:** {_left(steering, words)}",
    ]
    if "untold" in steering:
        purpose = steering["purpose"]
        parts.append(
            f"**{words['purpose']}:** {purpose['what']}\n\n**{words['intent']}:** {purpose['why']}"
        )
    return "\n\n".join(parts) + "\n"


def _where(flow: Flow, words: Words) -> str:
    taken = [each["stage"] for each in flow["stages"]]
    # The merge that an ended flow awaits is still the inspection's to the user.
    at = flow.get("at", BASIC[-1])
    # What the work skips is known only once its stages are settled.
    settled = len(taken) > 1
    line = _BETWEEN.join(_said(each, words, not settled or each in taken, at) for each in BASIC)
    return f"{line}\n{words['stages'][at]['says']}"


def _said(stage: str, words: Words, taken: bool, at: str) -> str:
    name = words["stages"][stage]["name"]
    if stage == at:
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
    said = words["count"].format(len(tasks | set(running.ids(steering))))
    # What the last plan waited for may be over once something new waits for the next.
    waits = "" if open_plan else " ".join(steering.get("end", "").split())
    return f"{said} ({waits})" if tasks and waits else said
