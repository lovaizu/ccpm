"""What a task's waits_for names, and when a task in it is waited for no more."""

from __future__ import annotations

import re
from collections.abc import Collection, Sequence
from typing import Any

from fault import Wrong

_ID = re.compile(r"[0-9]+")
# A new task has no id until its aim is taken in, so the aim names it by its place.
_PLACE = re.compile(r"\+([0-9]+)")
# The words that only point at an id, so that an item of nothing else beside one says nothing.
_POINTING = re.compile(r"(?i)(?<![a-z])(?:tasks?|id|no|and)(?![a-z])")


def settled(
    tasks: list[dict[str, Any]], new_ids: Sequence[str], completed_ids: Collection[str]
) -> list[dict[str, Any]]:
    """A canceled task is refused rather than dropped, so that no task it holds back is freed
    with no one deciding so."""
    placed = [_placed(each, new_ids) for each in tasks]
    held = freed(placed, completed_ids)
    ids = {each["id"] for each in held}
    for each in held:
        for waited in _waited_ids(each):
            if waited not in ids:
                raise Wrong(
                    f"task {each['id']} waits for {waited}, which is no task that's left or"
                    f" completed; keep task {waited} in the aim where it's still to do, or give"
                    f" task {each['id']} its waits_for without {waited}"
                )
    circle = _circle({each["id"]: _waited_ids(each) for each in held})
    if circle:
        raise Wrong(
            f"tasks wait for each other in a circle, {' waits for '.join(circle)}; take one of"
            " these out of the waits_for that holds it"
        )
    return held


def freed(tasks: list[dict[str, Any]], completed_ids: Collection[str]) -> list[dict[str, Any]]:
    found = []
    for each in tasks:
        left = [on for on in each.get("waits_for", []) if on not in completed_ids]
        task = {key: value for key, value in each.items() if key != "waits_for" or left}
        if left:
            task["waits_for"] = left
        found.append(task)
    return found


def _placed(task: dict[str, Any], new_ids: Sequence[str]) -> dict[str, Any]:
    if "waits_for" not in task:
        return task
    return {**task, "waits_for": [_named(task["id"], each, new_ids) for each in task["waits_for"]]}


def _named(task: str, waited: str, new_ids: Sequence[str]) -> str:
    place = _PLACE.fullmatch(waited)
    if place is None:
        # Taken as words, an id written another way would hold its task after that one completes.
        if not _ID.fullmatch(waited) and not any(c.isalpha() for c in _POINTING.sub("", waited)):
            raise Wrong(
                f"task {task} waits for {waited!r}, which says nothing in words; write a task's id"
                " as digits alone, such as 002, or +<place> alone for a new task of this aim, and"
                " say anything else that's awaited in words"
            )
        return waited
    at = int(place[1])
    if not 1 <= at <= len(new_ids):
        raise Wrong(
            f"task {task} waits for {waited}, which is none of the aim's {len(new_ids)} new"
            " tasks; count them from 1 in the aim's order, and write +<place> for one of them"
        )
    return new_ids[at - 1]


def _waited_ids(task: dict[str, Any]) -> list[str]:
    return [each for each in task.get("waits_for", []) if _ID.fullmatch(each)]


def _circle(waited: dict[str, list[str]]) -> list[str]:
    clear: set[str] = set()

    def from_(task: str, path: list[str]) -> list[str]:
        if task in path:
            return [*path[path.index(task) :], task]
        if task in clear:
            return []
        for each in waited[task]:
            found = from_(each, [*path, task])
            if found:
                return found
        clear.add(task)
        return []

    for task in waited:
        found = from_(task, [])
        if found:
            return found
    return []
