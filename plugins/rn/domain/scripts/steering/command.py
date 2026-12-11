"""Decides steering's command line: its subcommands, what each takes and prints, and the exit code
by which whoever ran it reads its result."""

from __future__ import annotations

import json
import os
from collections.abc import Callable, Sequence
from typing import Any

import form
from fault import Answer, Wrong, answered
from host import Host
from place import WorkPlace, of_folder, version
from repository import todo

from steering import closed, due, older, record, rounds, start

USAGE = """\
usage: steering aim <work>   (the aim on stdin)
       steering start <work> <id>   (a Fix's problem in words on stdin)
       steering mark <work> trying|enough|inspected
       steering due <work>
"""


def main(
    argv: Sequence[str], cwd: str, plugin_root: str, stdin: Callable[[], str], host: Host
) -> Answer:
    """`steering`'s answer to the arguments, run from `cwd`. No subcommand commits or pushes, as
    the orchestrator does so at each role's end and at each other end of a purpose. Besides the
    steering, `aim` writes `closed.json` and removes the closed tasks' Rounds and Fixes, and `start`
    makes a Round's or Fix's folder with its `problem.md` or `judges-by.json`. Each first checks
    the records that another rn wrote in this rn's form, so that no step meets a record of another
    form part way. `mark` refuses `trying` and `inspected` while a
    `TODO(rn@ccpm):` is left, as each marks a part still to make. A refusal changes nothing."""
    if not argv or argv[0] not in _SUBCOMMANDS or len(argv) != _SUBCOMMANDS[argv[0]][1]:
        return 2, "", USAGE
    aligned = answered("steering", lambda: _aligned(of_folder(cwd, argv[1]), plugin_root))
    if aligned[0] != 0:
        return aligned
    if argv[0] == "start":
        return answered(
            "steering", lambda: _start(of_folder(cwd, argv[1]), argv[2], plugin_root, stdin)
        )
    if argv[0] == "aim":
        return answered("steering", lambda: _aim(of_folder(cwd, argv[1]), plugin_root, stdin))
    if argv[0] == "mark":
        return answered(
            "steering", lambda: _mark(of_folder(cwd, argv[1]), argv[2], plugin_root, host)
        )
    subcommand = _SUBCOMMANDS[argv[0]][0]
    schemas = os.path.join(plugin_root, "domain", "schemas")
    return answered(
        "steering", lambda: subcommand(of_folder(cwd, argv[1]), list(argv[2:]), schemas)
    )


def _aligned(work: WorkPlace, plugin_root: str) -> Answer:
    if not os.path.isfile(work.steering):
        return 0, "", ""
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        with open(work.steering, encoding="utf-8") as f:
            held = json.load(f)
    except json.JSONDecodeError as error:
        raise Wrong(f"{work.steering}: isn't JSON: {error}") from None
    now = version(plugin_root)
    if held.get("rn") == now:
        return 0, "", ""
    # Checked as this rn's but not written: the version stays as it is until `aim` takes the work's
    # catch-up, so that it names the rn the work is caught up to, not only the form of its records.
    marked = {**older.read(held), "rn": now}
    found = form.faults(marked, os.path.join(schemas, "steering.schema.json"))
    found = [f"{work.steering}: {each}" for each in found] + rounds.faults(work, schemas)
    try:
        closed.held(work, schemas)
    except Wrong as why:
        found.append(str(why))
    if found:
        raise Wrong(
            f"the work's records were written by rn {held.get('rn', 'before 0.13.0')}, and this"
            f" is rn {now}; bring each into this rn's form, then run steering again: "
            + "; ".join(found)
        )
    return 0, "", ""


def _aim(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        aim = json.loads(stdin())
    except json.JSONDecodeError as error:
        raise Wrong(f"the aim isn't JSON: {error}") from None
    found = form.faults(aim, os.path.join(schemas, "aim.schema.json"))
    if found:
        raise Wrong("the aim leaves its schema, aim.schema.json: " + "; ".join(found))
    held = _steering(work, schemas) if os.path.isfile(work.steering) else None
    steering, ended = record.taken_in(held, aim, closed.held(work, schemas))
    _written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, ended, schemas)
    return 0, _lines(due.due(steering)), ""


def _mark(work: WorkPlace, stage: str, plugin_root: str, host: Host) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    steering = record.marked(_steering(work, schemas), stage)
    left = todo.left(work.worktree, host) if stage in _MADE else []
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    _written(work, steering)
    return 0, _lines(due.due(steering)), ""


def _start(work: WorkPlace, task: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    held = _steering(work, schemas)
    words = stdin() if _next(held, task) == "fixer" else ""
    marked, line = start.started(work, held, task, words, plugin_root)
    if marked != held:
        _written(work, marked)
    return 0, line, ""


def _next(steering: dict[str, Any], task: str) -> str:
    for each in steering["tasks"]:
        if each["id"] == task:
            return str(each.get("next", "generator"))
    return ""


def _due(work: WorkPlace, given: list[str], schemas: str) -> Answer:
    return 0, _lines(due.due(_steering(work, schemas))), ""


def _steering(work: WorkPlace, schemas: str) -> dict[str, Any]:
    return form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )


def _written(work: WorkPlace, steering: dict[str, Any]) -> None:
    with open(work.steering, "w", encoding="utf-8") as f:
        json.dump(steering, f, indent=2, ensure_ascii=False)
        f.write("\n")


def _lines(lines: list[str]) -> str:
    return "".join(f"{each}\n" for each in lines)


_MADE = {"trying", "inspected"}
_SUBCOMMANDS: dict[str, tuple[Callable[[WorkPlace, list[str], str], Answer], int]] = {
    "aim": (_due, 2),
    "start": (_due, 3),
    "mark": (_due, 3),
    "due": (_due, 2),
}
