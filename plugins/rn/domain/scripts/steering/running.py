"""Which parts of the work run now, as the orchestrator starts them and as they end, so that no part
is started twice, one that a stop cut off is started again, and the user sees what goes on."""

from __future__ import annotations

import copy
from collections.abc import Collection
from typing import Any

from fault import Wrong

# A steering as `json.load` gives it, in its schema's form.
Steering = dict[str, Any]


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


def aside(steering: Steering, part: str, words: str, known: Collection[str]) -> Steering:
    """A part that writes no result of its own, such as a search, a role-play, or a try."""
    if part.isdigit():
        raise Wrong(f"{part} is a task's id; start a task by `steering start`")
    if part in ids(steering):
        raise Wrong(f"{part} runs already; where it failed, `steering done` it first")
    if part in known:
        return begun(steering, part)
    # Japanese writes the colon at full width.
    name, _, what_for = (
        each.strip() for each in " ".join(words.split()).replace("\uff1a", ": ", 1).partition(": ")
    )
    if not name or not what_for:
        raise Wrong(
            f"the user would see nothing of what {part!r} is for; give on stdin, in the language of"
            " the talk, its short name, then `: `, then what it's for in a few words"
        )
    return begun(steering, part, name=name, **{"for": what_for})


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
