from __future__ import annotations

import json
import os
from collections.abc import Sequence

from agent import RN_AGENT_TYPE_PREFIX
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, rounds, taken

USAGE = "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
_ROLES_THAT_WRITE_A_RESULT = {"generator", "refactorer", "evaluator", "fixer"}
_KEEPS_THE_ROLE_GOING = 2


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    agent = str(hook.get("agent_type") or "")
    role = agent[len(RN_AGENT_TYPE_PREFIX) :]
    if not agent.startswith(RN_AGENT_TYPE_PREFIX) or role not in _ROLES_THAT_WRITE_A_RESULT:
        return 0, "", ""
    name = rounds.RESULTS[role][0]
    reply = str(hook.get("last_assistant_message") or "")
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        served = _served(reply, name, schemas)
        untaken = taken.untaken(*served, role, schemas) if served else None
    except Wrong as why:
        return _KEEPS_THE_ROLE_GOING, "", f"role: {why}\n"
    if served is None:
        says = (
            f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
        )
        return _KEEPS_THE_ROLE_GOING, "", f"role: {says}, as your Output says\n"
    work, entry = served
    if untaken is not None and not _carries_across_line_breaks(reply, untaken.words):
        return _KEEPS_THE_ROLE_GOING, "", _asks_to_pass_on(untaken, os.path.join(entry, name))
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
    if not os.path.isfile(path) and not _removed_with_its_closed_task(work, entry, schemas):
        return None
    return work, entry


def _removed_with_its_closed_task(work: WorkPlace, entry: str, schemas: str) -> bool:
    task = os.path.basename(os.path.dirname(entry))
    return closed.how(work, task, schemas) is not None


def _carries_across_line_breaks(reply: str, words: str) -> bool:
    return " ".join(words.split()) in " ".join(reply.split())


def _asks_to_pass_on(untaken: taken.Untaken, path: str) -> str:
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
