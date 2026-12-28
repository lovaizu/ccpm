"""Which parts of the work run now, as the orchestrator starts them and as they end, so that no part
is started twice, one that a stop cut off is started again, and the user sees what goes on."""

from __future__ import annotations

import copy
from collections.abc import Collection
from typing import Any

from fault import Wrong

# A steering as `json.load` gives it, in its schema's form.
Steering = dict[str, Any]
# Where the orchestrator makes a planned task by itself, its part runs this role.
BY_ITSELF = "orchestrator"
INSPECTS = frozenset(("inspector", "acceptance-tester"))
OF_RN = ("architect", "decomposer", *sorted(INSPECTS))


def begun(steering: Steering, part: str, **said: str) -> Steering:
    marked = done(steering, part)
    marked["running"] = [*marked.get("running", []), {"part": part, **said}]
    return marked


def done(steering: Steering, part: str) -> Steering:
    marked = copy.deepcopy(steering)
    for key in ("running", "cut"):
        left = [each for each in marked.pop(key, []) if each["part"] != part]
        if left:
            marked[key] = left
    return marked


def ended(steering: Steering, part: str) -> Steering:
    if part not in ids(steering):
        runs = ", ".join(sorted(ids(steering))) or "none"
        raise Wrong(f"no part {part!r} runs; name one that does: {runs}")
    return done(steering, part)


def stopped(steering: Steering) -> Steering:
    """What else ran is due again by the rest of the record, which holds nothing of these."""
    marked = copy.deepcopy(steering)
    cut = [each for each in marked.pop("running", []) if "name" in each]
    if cut:
        marked["cut"] = [*marked.get("cut", []), *cut]
    return marked


def ids(steering: Steering) -> Collection[str]:
    return {each["part"] for each in steering.get("running", [])}


def tasks_made(steering: Steering, tasks: Collection[str]) -> Steering:
    """The orchestrator's own making, which the user sees as any other's."""
    marked = steering
    for each in tasks:
        marked = begun(marked, each, role=BY_ITSELF)
    return marked


def by_itself(steering: Steering, part: str) -> bool:
    return {"part": part, "role": BY_ITSELF} in steering.get("running", [])


def of_its_own(steering: Steering, part: str) -> bool:
    """No role's result tells what came of it, so only the orchestrator can."""
    named = any("name" in each for each in steering["running"] if each["part"] == part)
    return named or by_itself(steering, part)


def aside(steering: Steering, part: str, words: str, phase: str | None = None) -> Steering:
    """A part that writes no result of its own, such as a search or a role-play, or that makes
    something of the work before any plan holds it, in the phase given. Named again while it runs,
    it takes the new words, as a result may change what it goes on for."""
    if part.isdigit() or part in OF_RN:
        raise Wrong(f"{part} is a part of rn's own; start it by `steering start`")
    # Japanese writes the colon at full width.
    name, _, what_for = (
        each.strip() for each in " ".join(words.split()).replace("\uff1a", ": ", 1).partition(": ")
    )
    if not name or not what_for:
        raise Wrong(
            f"the user would see nothing of what {part!r} is for; give on stdin, in the language of"
            " the talk, its short name, then `: `, then what it's for in a few words"
        )
    had = next((each for each in steering.get("running", []) if each["part"] == part), {})
    phase = phase or had.get("phase")
    said = {"name": name, "for": what_for, **({"phase": phase} if phase else {})}
    marked = begun(steering, part, **said)
    if "way" in marked.get("flow", {}):
        marked["flow"]["way"]["begun"] = True
    return marked


def shown(steering: Steering, words: dict[str, Any]) -> list[dict[str, Any]]:
    tasks = {each["id"]: each for each in steering["tasks"]}
    found = []
    for each in steering.get("running", []):
        part = each["part"]
        if "name" in each:
            found.append(each)
        elif part in words["parts"]:
            found.append(words["parts"][part])
        elif part in tasks:
            # A task that an older rn planned has no name of its own.
            found.append({"name": tasks[part]["task"], **tasks[part]})
    return found
