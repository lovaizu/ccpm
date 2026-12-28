"""What rn's hook does once one of rn's roles ends, so that no instruction to a role or restart of
it holds what must happen every time."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence

from agent import RN_AGENT
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, rounds, taken

USAGE = "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
# The roles of rn that write a result, and those that give their findings in their reply alone.
_ROLES = {"generator", "refactorer", "evaluator", "fixer", "decomposer"}
_IN_REPLY = {"inspector", "acceptance-tester"}


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    """2 keeps the role going with the message until its result holds, or its reply says why the
    work doesn't go on from it."""
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    agent = str(hook.get("agent_type") or "")
    role = agent[len(RN_AGENT) :]
    # Claude Code tells the hook of the work that the role served only by the role's reply.
    reply = str(hook.get("last_assistant_message") or "")
    schemas = os.path.join(plugin_root, "domain", "schemas")
    if agent == "fork":
        # Any other fork gives its judgment to the orchestrator, and nothing to the records.
        designs = _last_line(reply).endswith(os.path.join("design", "design.json"))
        return _of_the_whole("architect", reply, schemas) if designs else (0, "", "")
    if not agent.startswith(RN_AGENT) or role not in _ROLES | _IN_REPLY:
        return 0, "", ""
    if role in _IN_REPLY:
        return _found(role, reply, schemas)
    if role == "decomposer":
        return _of_the_whole(role, reply, schemas)
    return _wrote(role, reply, schemas)


def _wrote(role: str, reply: str, schemas: str) -> Answer:
    name = rounds.RESULTS[role][0]
    try:
        served = _served(reply, name, schemas)
        untaken = taken.untaken(*served, role, schemas) if served else None
    except Wrong as why:
        return 2, "", f"role: {why}\n"
    if served is None:
        return _unnamed(name)
    work, entry = served
    if untaken is not None and not _carries(reply, untaken.words):
        return 2, "", _asks(untaken, os.path.join(entry, name))
    trial.removed(work, entry)
    return 0, "", ""


def _of_the_whole(role: str, reply: str, schemas: str) -> Answer:
    path = _last_line(reply)
    name = "design.json" if role == "architect" else "plan.json"
    try:
        work = of_folder(os.sep, os.path.dirname(os.path.dirname(path)))
        if path != (work.design if role == "architect" else work.plan) or not os.path.isfile(path):
            return _unnamed(name)
    except Wrong:
        return _unnamed(name)
    try:
        (taken.designed if role == "architect" else taken.planned)(work, schemas)
    except Wrong as why:
        return 2, "", f"role: {why}\n"
    return 0, "", ""


def _found(role: str, reply: str, schemas: str) -> Answer:
    try:
        taken.found(of_folder(os.sep, _last_line(reply)), role, schemas)
    except Wrong:
        says = "end your reply with the path that your start names `Work`, alone on its last line"
        return 2, "", f"role: {says}, as your Output says\n"
    return 0, "", ""


def _unnamed(name: str) -> Answer:
    says = f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
    return 2, "", f"role: {says}, as your Output says\n"


def _last_line(reply: str) -> str:
    lines = reply.strip().splitlines()
    return lines[-1].strip().strip("`") if lines else ""


def _served(reply: str, name: str, schemas: str) -> tuple[WorkPlace, str] | None:
    path = _last_line(reply)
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
