"""Decides where the best practice of each kind lies and what of it each role gets: rn's best
practices and those that the user's repository keeps, each read from its `best-practice.json`,
the goal and conditions alone that an evaluator judges by."""

from __future__ import annotations

import copy
import json
import os
from typing import Any

from fault import Wrong

_FILE = "best-practice.json"

# A best practice as its best-practice.json holds it, in the form of
# dev/rn/best-practice.schema.json.
Practice = dict[str, Any]


def kinds(plugin_root: str, worktree: str | None = None) -> dict[str, str]:
    """The folder of each kind's best practice.

    Takes: rn's folder, and the worktree rn runs in, where the user's repository may keep best
    practices of its own.
    Gives: each kind by its folder's name, to rn's `domain/best-practices/<kind>/`, or to the
    worktree's `.rn/best-practices/<kind>/` where it holds one, as a project's own rules come
    before any other's.
    Changes: nothing.
    Refuses: nothing; a folder with no `best-practice.json` is no kind.
    """
    found = _found(os.path.join(plugin_root, "domain", "best-practices"))
    if worktree is not None:
        found.update(_found(os.path.join(worktree, ".rn", "best-practices")))
    return found


def _found(top: str) -> dict[str, str]:
    """Each kind whose folder in `top` holds a best-practice.json, by the folder's name; none
    where `top` isn't there."""
    found: dict[str, str] = {}
    for kind in os.listdir(top) if os.path.isdir(top) else []:
        folder = os.path.join(top, kind)
        if os.path.isfile(os.path.join(folder, _FILE)):
            found[kind] = folder
    return found


def read(folder: str) -> Practice:
    """The best practice in the folder.

    Takes: the folder of a kind's best practice.
    Gives: its `best-practice.json`.
    Changes: nothing.
    Refuses: Wrong where the file is missing or isn't JSON, naming the file.
    """
    path = os.path.join(folder, _FILE)
    try:
        with open(path, encoding="utf-8") as file:
            practice = json.load(file)
    except FileNotFoundError:
        raise Wrong(f"{path}: no best practice lies there") from None
    except ValueError as error:
        raise Wrong(f"{path}: isn't JSON: {error}") from None
    return practice


def judged(practice: Practice) -> dict[str, Any]:
    """What an evaluator judges by.

    Takes: the best practice.
    Gives: its goal's `what` and its critical success factors, each condition with its `id`,
    `about`, and `what` alone, leaving out each practice, as the evaluator judges what the people
    get, not how it was made.
    Changes: nothing.
    Refuses: nothing.
    """
    goal = copy.deepcopy(practice["goal"])
    for condition in conditions(goal):
        # A condition's practice is its why and its items, which its form holds beside it.
        del condition["why"], condition["items"]
    return goal


def conditions(goal: dict[str, Any]) -> list[dict[str, Any]]:
    """Each necessary condition of a best practice's goal, or of what `judged` gives, in its
    order."""
    return [
        condition
        for factor in goal["critical_success_factors"]
        for condition in factor["necessary_conditions"]
    ]
