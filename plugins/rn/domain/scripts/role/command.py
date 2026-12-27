"""What rn's hooks do, so that no instruction to an AI or restart of it holds what must happen
every time."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

from agent import RN_AGENT
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, rounds, taken

from role import report

USAGE = (
    "usage: role ended      (Claude Code's input of SubagentStop on stdin)\n"
    "       role reported   (Claude Code's input of UserPromptSubmit on stdin)\n"
)
# The roles of rn that write a result, as the inspector gives its findings in its reply alone.
_ROLES = {"generator", "refactorer", "evaluator", "fixer"}


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    if list(argv) == ["reported"]:
        return report.shown(json.loads(given), plugin_root)
    if list(argv) == ["ended"]:
        return _ended(json.loads(given), plugin_root)
    return 2, "", USAGE


def _ended(hook: dict[str, Any], plugin_root: str) -> Answer:
    """2 keeps the role going with the message until its result holds, or its reply says why the
    work doesn't go on from it."""
    agent = str(hook.get("agent_type") or "")
    role = agent[len(RN_AGENT) :]
    if not agent.startswith(RN_AGENT) or role not in _ROLES:
        return 0, "", ""
    name = rounds.RESULTS[role][0]
    # Claude Code tells the hook of the work that the role served only by the role's reply.
    reply = str(hook.get("last_assistant_message") or "")
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        served = _served(reply, name, schemas)
        untaken = taken.untaken(*served, role, schemas) if served else None
    except Wrong as why:
        return 2, "", f"role: {why}\n"
    if served is None:
        says = (
            f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
        )
        return 2, "", f"role: {says}, as your Output says\n"
    work, entry = served
    if untaken is not None and not _carries(reply, untaken.words):
        return 2, "", _asks(untaken, os.path.join(entry, name))
    trial.removed(work, entry)
    return 0, "", ""


def _served(reply: str, name: str, schemas: str) -> tuple[WorkPlace, str] | None:
    lines = reply.strip().splitlines()
    path = lines[-1].strip().strip("`") if lines else ""
    entry = os.path.dirname(path)
    tasks = os.path.dirname(os.path.dirname(entry))
    named = os.path.isabs(path) and os.path.basename(path) == name
    if not named or os.path.basename(tasks) != "tasks":
        return None
    try:
        work = of_folder(os.sep, os.path.dirname(tasks))
    except Wrong:
        return None
    # The result's file goes with its task once that closes.
    task = os.path.basename(os.path.dirname(entry))
    if not os.path.isfile(path) and closed.how(work, task, schemas) is None:
        return None
    return work, entry


def _carries(reply: str, words: str) -> bool:
    # A reply may break the line anywhere.
    return " ".join(words.split()) in " ".join(reply.split())


def _asks(untaken: taken.Untaken, path: str) -> str:
    """The reply alone reaches the orchestrator, as Claude Code hands what this hook says to the
    role that ends."""
    beside = (
        " Beside it, say what you made, found, or ask, and write no result file, as the closed"
        " task keeps none."
        if untaken.closed
        else ""
    )
    return (
        "role: reply once more with the next line as it stands, as only your reply brings it to the"
        f" orchestrator.{beside} End that reply with {path} alone on its last line.\n"
        f"{untaken.words}\n"
    )
