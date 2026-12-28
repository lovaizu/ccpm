"""Where the best practice of each kind lies, and what of it each role gets."""

from __future__ import annotations

import copy
import json
import os
from typing import Any

from fault import Wrong

_FILE = "best-practice.json"
# Absent from a best practice of the older form, such as a project's own.
_OF_THE_USE = ("at_a_loss", "trial")

# A best practice as its best-practice.json holds it, in the form of
# dev/rn/best-practice.schema.json.
Practice = dict[str, Any]


def kinds(plugin_root: str, worktree: str | None = None) -> dict[str, str]:
    """A worktree's own best practice of a kind comes before rn's, as a project's own rules come
    before any other's."""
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
    """An evaluator judges what the people get, not how it was made, so it takes what they're at a
    loss with and how their use is tried."""
    goal = copy.deepcopy(practice["goal"])
    goal.update({key: copy.deepcopy(practice[key]) for key in _OF_THE_USE if key in practice})
    for condition in conditions(goal):
        del condition["why"], condition["items"]
    return goal


def judged_by(practices: dict[str, Practice]) -> dict[str, dict[str, Any]]:
    """Each goal stays under its kind, as each best practice numbers its conditions from N1."""
    return {kind: judged(practice) for kind, practice in practices.items()}


def conditions(goal: dict[str, Any]) -> list[dict[str, Any]]:
    return [
        condition
        for factor in goal["critical_success_factors"]
        for condition in factor["necessary_conditions"]
    ]
