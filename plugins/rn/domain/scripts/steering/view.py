from __future__ import annotations

from collections.abc import Collection
from typing import Any

from steering import designing, running
from steering.designing import Steering
from steering.pending import unplanned
from steering.phases import BASIC
from steering.words import Words, of

_BETWEEN_PHASES = " › "


def message(steering: Steering, lacks: Collection[str] = ()) -> str:
    words = of(steering["flow"])
    proposed = _proposal(steering, words) if proposes(steering) else ""
    count = len(designing.undecided(steering))
    all_told = words["to_decide"].format(count) if count > 1 else ""
    asks = "\n\n".join(each for each in (proposed, steering.get("asks", ""), all_told) if each)
    parts = [
        _where(steering, words),
        _titled(words["for_you"], asks, words),
        *_as_it_is(steering, lacks, words),
        _titled(words["in_progress"], _list(_shown(steering, words)), words),
        f"**{words['left']}:** {_left(steering, lacks, words)}",
    ]
    if "untold" in steering and not proposed:
        purpose = steering["purpose"]
        parts.append(
            f"**{words['purpose']}:** {purpose['what']}\n\n**{words['intent']}:** {purpose['why']}"
        )
    return "\n\n".join(parts) + "\n"


def proposes(steering: Steering) -> bool:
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
    now = {flow.get("at", BASIC[-1]), *_running_phases(steering)}
    settled = len(taken) > 1
    if not settled and "way" in flow:
        without = flow["way"].get("without", [])
        taken, settled = [each for each in BASIC if each not in without], True
    line = _BETWEEN_PHASES.join(
        _said(each, words, not settled or each in taken, now) for each in BASIC
    )
    return "\n".join([line, *(words["phases"][each]["says"] for each in BASIC if each in now)])


def _running_phases(steering: Steering) -> set[str]:
    phases = {**running.PHASE_OF, **{each["id"]: each["phase"] for each in steering["tasks"]}}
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


def _shown(steering: Steering, words: Words) -> list[dict[str, Any]]:
    tasks = {each["id"]: each for each in steering["tasks"]}
    found = []
    for each in steering.get("running", []):
        part = each["part"]
        if "name" in each:
            found.append(each)
        elif part in words["parts"]:
            found.append(words["parts"][part])
        elif part in tasks:
            found.append({"name": tasks[part]["task"], **tasks[part]})
    return found


def _list(parts: list[dict[str, Any]]) -> str:
    return "\n".join(
        f"- {each['name']}: {each['for']}" if "for" in each else f"- {each['name']}"
        for each in parts
    )


def _as_it_is(steering: Steering, lacks: Collection[str], words: Words) -> list[str]:
    if "left" not in steering or _to_do(steering, lacks):
        return []
    return [_titled(words["as_it_is"], "\n".join(f"- {each}" for each in steering["left"]), words)]


def _to_do(steering: Steering, lacks: Collection[str]) -> set[str]:
    return {
        *(each["id"] for each in [*steering["tasks"], *steering.get("findings", [])]),
        *running.ids(steering),
        *lacks,
    }


def _left(steering: Steering, lacks: Collection[str], words: Words) -> str:
    tasks, open_plan = {each["id"] for each in steering["tasks"]}, unplanned(steering)
    before_a_plan = "planned" not in steering and steering["flow"].get("at") in BASIC[:2]
    if not tasks and (open_plan or before_a_plan):
        return words["not_divided"]
    coarse = any("coarse" in each for each in steering["tasks"])
    said = words["count_so_far" if coarse else "count"].format(len(_to_do(steering, lacks)))
    waits = "" if open_plan else " ".join(steering.get("end", "").split())
    return f"{said} ({waits})" if tasks and waits else said
