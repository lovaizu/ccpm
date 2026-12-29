from __future__ import annotations

import json
import os
from collections.abc import Sequence

from agent import RN_AGENT_TYPE_PREFIX
from fault import Answer, Wrong
from place import DESIGN, PLAN, PROBLEM, WorkPlace, of_folder, schema_folder
from repository import trial
from steering import closed, roles, rounds, running, taken

USAGE = "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
_KEEPS_THE_ROLE_GOING = 2
_WRITE_A_RESULT = {*map(roles.role_of, rounds.RESULTS), "decomposer"}


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    agent = str(hook.get("agent_type") or "")
    role = agent[len(RN_AGENT_TYPE_PREFIX) :]
    reply = str(hook.get("last_assistant_message") or "")
    schemas = schema_folder(plugin_root)
    if agent == "fork":
        designs = _last_line(reply).endswith(DESIGN)
        return _of_the_whole("architect", reply, schemas) if designs else (0, "", "")
    known = _WRITE_A_RESULT.union(running.INSPECTS)
    if not agent.startswith(RN_AGENT_TYPE_PREFIX) or role not in known:
        return 0, "", ""
    if role in running.INSPECTS:
        return _found(role, reply, schemas)
    if role == "decomposer":
        return _of_the_whole(role, reply, schemas)
    return _wrote(role, reply, schemas)


def _wrote(role: str, reply: str, schemas: str) -> Answer:
    record = _record(role, reply)
    name = rounds.RESULTS[record][0]
    try:
        served = _served(reply, name, schemas)
        if served and record == "evaluator" and _tests_what_was_never_doubted(served[1]):
            return _unplayed(served[1])
        untaken = taken.untaken(*served, record, schemas) if served else None
    except Wrong as why:
        return _KEEPS_THE_ROLE_GOING, "", f"role: {why}\n"
    if served is None:
        return _unnamed(_names_of(role))
    work, entry = served
    if untaken is not None and not _carries_across_line_breaks(reply, untaken.words_on_one_line):
        return _KEEPS_THE_ROLE_GOING, "", _asks(untaken, os.path.join(entry, name))
    trial.removed(work, entry)
    return 0, "", ""


def _record(role: str, reply: str) -> str:
    plays = os.path.basename(_last_line(reply)) == rounds.RESULTS[rounds.PLAY][0]
    return rounds.PLAY if role == "evaluator" and plays else role


def _names_of(role: str) -> str:
    return " or ".join(
        file for record, (file, _) in rounds.RESULTS.items() if roles.role_of(record) == role
    )


def _tests_what_was_never_doubted(entry: str) -> bool:
    given = rounds.given(entry)
    doubted = rounds.PLAY in given or os.path.isfile(os.path.join(entry, PROBLEM))
    return "evaluator" in given and not doubted


def _unplayed(entry: str) -> Answer:
    says = (
        f"{os.path.basename(entry)} holds no {rounds.RESULTS[rounds.PLAY][0]}, as the start that"
        " plays writes it before any test; write it as that start does, and end your reply with its"
        " absolute path alone on its last line"
    )
    return _KEEPS_THE_ROLE_GOING, "", f"role: {says}\n"


def _of_the_whole(role: str, reply: str, schemas: str) -> Answer:
    path = _last_line(reply)
    file, take = (DESIGN, taken.designed) if role == "architect" else (PLAN, taken.planned)
    name = os.path.basename(file)
    try:
        work = of_folder(os.sep, os.path.dirname(os.path.dirname(path)))
        if path != os.path.join(work.folder, file) or not os.path.isfile(path):
            return _unnamed(name)
    except Wrong:
        return _unnamed(name)
    try:
        take(work, schemas)
    except Wrong as why:
        return _KEEPS_THE_ROLE_GOING, "", f"role: {why}\n"
    return 0, "", ""


def _found(role: str, reply: str, schemas: str) -> Answer:
    says = "end your reply with the path that your start names `Work`, alone on its last line"
    try:
        work = of_folder(os.sep, _last_line(reply))
    except Wrong:
        return _KEEPS_THE_ROLE_GOING, "", f"role: {says}, as your Output says\n"
    try:
        taken.found(work, role, schemas)
    except Wrong as why:
        return _KEEPS_THE_ROLE_GOING, "", f"role: {why}; then {says}\n"
    return 0, "", ""


def _unnamed(name: str) -> Answer:
    says = f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
    return _KEEPS_THE_ROLE_GOING, "", f"role: {says}, as your Output says\n"


def _last_line(reply: str) -> str:
    lines = reply.strip().splitlines()
    return lines[-1].strip().strip("`") if lines else ""


def _served(reply: str, name: str, schemas: str) -> tuple[WorkPlace, str] | None:
    path = _last_line(reply)
    entry = os.path.dirname(path)
    tasks = os.path.dirname(os.path.dirname(entry))
    if not os.path.isabs(path) or os.path.basename(path) != name:
        return None
    try:
        work = of_folder(os.sep, os.path.dirname(tasks))
    except Wrong:
        return None
    if tasks != work.tasks:
        return None
    task = os.path.basename(os.path.dirname(entry))
    if _neither_written_nor_gone_with_its_task(path, work, task, schemas):
        return None
    return work, entry


def _neither_written_nor_gone_with_its_task(
    path: str, work: WorkPlace, task: str, schemas: str
) -> bool:
    return not os.path.isfile(path) and closed.how(work, task, schemas) is None


def _carries_across_line_breaks(reply: str, words: str) -> bool:
    return " ".join(words.split()) in " ".join(reply.split())


def _asks(untaken: taken.Untaken, path: str) -> str:
    beside = (
        " Beside it, say what you made, found, or ask, and write no result file, as the closed"
        " task keeps none."
        if untaken.closed
        else ""
    )
    return (
        "role: reply once more with the next line as it stands, as only your reply brings it to the"
        f" orchestrator.{beside} End that reply with {path} alone on its last line.\n"
        f"{untaken.words_on_one_line}\n"
    )
