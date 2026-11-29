"""Decides what rn's hook does once one of rn's roles ends, so that no instruction to a role or
restart of it holds what must happen every time: it finds the role's work by the result that the
role names last, checks each result of that work against its schema and keeps the role going
until each holds, moves each task on by its role's result, and removes the trials' folders that
the role leaves."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

import form
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, record, rounds

USAGE = "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
# The roles of rn that write a result, as Claude Code names a plugin's agent in `agent_type`.
_ROLES = {"generator", "refactorer", "evaluator", "fixer"}


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    """The exit code, stdout, and stderr of `role ended`, with Claude Code's input of the
    SubagentStop event, and with rn's folder at `plugin_root`.

    - For an agent that isn't one of rn's roles that write a result, as `agent_type` names it,
      `rn:<role>` or `<role>`: 0, doing nothing.
    - For one of those roles: its work is the one whose result the last line of its reply,
      `last_assistant_message`, names by its absolute path, as
      `<worktree>/.rn/<work>/tasks/<id>/<nn>-<stage>/<role>.json`, as Claude Code tells the hook
      nothing else of which work the role served. 2 where that line names no such result that
      lies there, saying to end the reply with it. Otherwise 2 with each result of the work that
      leaves its schema, a Round's or a Fix's, a line each as `form.held` names it, and each entry
      of a task that this role takes next with no result of the role yet, changing nothing, so
      that Claude Code keeps the role going with those words until each holds. Otherwise it moves
      each task on by its next role's result as `record.moved` does, writing the steering where it
      changes and the closed tasks as `closed.added` does, removes the work's trials' folders as
      `trial.removed` does, and gives 0.
    - 2 with the usage where the arguments are other than `ended`.
    """
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    role = str(hook.get("agent_type") or "").split(":")[-1]
    if role not in _ROLES:
        return 0, "", ""
    name = rounds.RESULTS[role][0]
    work = _served(str(hook.get("last_assistant_message") or ""), name)
    if work is None:
        says = (
            f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
        )
        return 2, "", f"role: {says}, as your Output says\n"
    schemas = os.path.join(plugin_root, "domain", "schemas")
    faults = rounds.faults(work, schemas) + _missing(work, role, schemas)
    if faults:
        return 2, "", "".join(f"role: {each}\n" for each in faults)
    _moved(work, schemas)
    trial.removed(work)
    return 0, "", ""


def _served(reply: str, name: str) -> WorkPlace | None:
    """The work whose result of the name the reply's last line names, as a file that lies at
    `<worktree>/.rn/<work>/tasks/<id>/<entry>/<name>`, else None."""
    lines = reply.strip().splitlines()
    path = lines[-1].strip().strip("`") if lines else ""
    tasks = os.path.dirname(os.path.dirname(os.path.dirname(path)))
    named = os.path.isabs(path) and os.path.basename(path) == name
    if not named or os.path.basename(tasks) != "tasks" or not os.path.isfile(path):
        return None
    try:
        return of_folder(os.sep, os.path.dirname(tasks))
    except Wrong:
        return None


def _missing(work: WorkPlace, role: str, schemas: str) -> list[str]:
    """Each entry of a task that the role takes next and that holds no result of the role, in
    words, as a role that ends without its result leaves its task where it was."""
    held = _steering(work, schemas)
    found = []
    for each in held["tasks"] if held else []:
        if each.get("next", "generator") != role or "entry" not in each:
            continue
        folder = os.path.join(rounds.folder_of(work, each["id"]), each["entry"])
        name = rounds.RESULTS[role][0]
        if not os.path.isfile(os.path.join(folder, name)):
            found.append(f"{folder} holds no {name}; write it as your Output says")
    return found


def _moved(work: WorkPlace, schemas: str) -> None:
    """Moves each task on by its next role's result, writing the steering where it changes, and
    adding each task it completes to the closed tasks; the work with no steering yet, before its
    first aim, has nothing to move."""
    held = _steering(work, schemas)
    if held is None:
        return
    steering, completed = record.moved(held, _results(work, held, schemas))
    closed.added(work, completed, schemas)
    if steering != held:
        with open(work.steering, "w", encoding="utf-8") as f:
            json.dump(steering, f, indent=2, ensure_ascii=False)
            f.write("\n")


def _results(work: WorkPlace, steering: dict[str, Any], schemas: str) -> dict[str, Any]:
    """For each task with an entry, the results that its entry holds, by role."""
    return {
        each["id"]: rounds.results(
            os.path.join(rounds.folder_of(work, each["id"]), each["entry"]), schemas
        )
        for each in steering["tasks"]
        if "entry" in each
    }


def _steering(work: WorkPlace, schemas: str) -> dict[str, Any] | None:
    if not os.path.isfile(work.steering):
        return None
    return form.held(work.steering, os.path.join(schemas, "steering.schema.json"), "the steering")
