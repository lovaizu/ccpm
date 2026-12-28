from __future__ import annotations

import copy
import json
import os
from typing import Any

from fault import Wrong

_FILE = "best-practice.json"
_OF_THE_USE_WHERE_HELD = ("at_a_loss", "trial")

Practice = dict[str, Any]


def kinds(plugin_root: str, worktree: str | None = None) -> dict[str, str]:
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
    goal = copy.deepcopy(practice["goal"])
    goal.update(
        {key: copy.deepcopy(practice[key]) for key in _OF_THE_USE_WHERE_HELD if key in practice}
    )
    for condition in conditions(goal):
        del condition["why"], condition["items"]
    return goal


def judged_by(practices: dict[str, Practice]) -> dict[str, dict[str, Any]]:
    return {kind: judged(practice) for kind, practice in practices.items()}


def conditions(goal: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        condition
        for factor in goal["critical_success_factors"]
        for condition in factor["necessary_conditions"]
    ]
