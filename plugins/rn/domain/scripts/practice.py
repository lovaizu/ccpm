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
    """The folder of each kind's best practice, by kind: rn's own, and the worktree's at
    `.rn/best-practices/<kind>/`, which comes before rn's, as a project's own rules come before any
    other's."""
    found = _found(os.path.join(plugin_root, "domain", "best-practices"))
    if worktree is not None:
        found.update(_found(os.path.join(worktree, ".rn", "best-practices")))
    return found


def _found(top: str) -> dict[str, str]:
    found: dict[str, str] = {}
    for kind in os.listdir(top) if os.path.isdir(top) else []:
        folder = os.path.join(top, kind)
        if os.path.isfile(os.path.join(folder, _FILE)):
            found[kind] = folder
    return found


def read(folder: str) -> Practice:
    """Raises Wrong where the folder holds no `best-practice.json` or it isn't JSON."""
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
    """What an evaluator judges by, as it judges what the people get, not how it was made."""
    goal = copy.deepcopy(practice["goal"])
    for condition in conditions(goal):
        del condition["why"], condition["items"]
    return goal


def conditions(goal: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        condition
        for factor in goal["critical_success_factors"]
        for condition in factor["necessary_conditions"]
    ]
