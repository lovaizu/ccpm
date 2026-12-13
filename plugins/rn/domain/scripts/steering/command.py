"""steering's command line, by which the orchestrator writes where the work stands and reads
what's due."""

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

from steering import closed, due, flow, kept, older, record, rounds, stages, start

USAGE = """\
usage: steering aim <work>   (the aim on stdin)
       steering start <work> <id>   (a Fix's problem in words on stdin)
       steering mark <work> trying|enough|inspected|handed|signed
       steering due <work>
"""


def main(
    argv: Sequence[str], cwd: str, plugin_root: str, stdin: Callable[[], str], host: Host
) -> Answer:
    """No subcommand commits or pushes, as the orchestrator does so at each role's end and at each
    other end of a purpose."""
    if not argv or argv[0] not in _SUBCOMMANDS or len(argv) != _SUBCOMMANDS[argv[0]][1]:
        return 2, "", USAGE
    if argv[0] == "start":
        return answered(
            "steering",
            lambda: _alone(
                argv[1], cwd, plugin_root, lambda work: _start(work, argv[2], plugin_root, stdin)
            ),
        )
    if argv[0] == "aim":
        return answered(
            "steering",
            lambda: _alone(argv[1], cwd, plugin_root, lambda work: _aim(work, plugin_root, stdin)),
        )
    if argv[0] == "mark":
        return answered(
            "steering",
            lambda: _alone(
                argv[1], cwd, plugin_root, lambda work: _mark(work, argv[2], plugin_root, host)
            ),
        )
    aligned = answered("steering", lambda: _aligned(of_folder(cwd, argv[1]), plugin_root))
    if aligned[0] != 0:
        return aligned
    subcommand = _SUBCOMMANDS[argv[0]][0]
    schemas = os.path.join(plugin_root, "domain", "schemas")
    return answered(
        "steering", lambda: subcommand(of_folder(cwd, argv[1]), list(argv[2:]), schemas)
    )


def _alone(folder: str, cwd: str, plugin_root: str, write: Callable[[WorkPlace], Answer]) -> Answer:
    work = of_folder(cwd, folder)
    with kept.alone(work):
        _aligned(work, plugin_root)
        return write(work)


def _aligned(work: WorkPlace, plugin_root: str) -> Answer:
    """So that no step meets a record that another rn wrote in another form part way."""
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
    if "flows" in steering:
        steering = flow.moved(flow.staged(steering))
    kept.written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, ended, schemas)
    return 0, _lines(due.due(steering)), ""


def _mark(work: WorkPlace, mark: str, plugin_root: str, host: Host) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    held = _steering(work, schemas)
    if "flows" in held:
        steering = flow.moved(flow.signed(held, mark))
    else:
        steering = record.marked(held, mark)
    left = todo.left(work.worktree, host) if _claims_made(held, mark) else []
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    return 0, _lines(due.due(steering)), ""


def _start(work: WorkPlace, task: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    held = _steering(work, schemas)
    words = stdin() if _next(held, task) == "fixer" else ""
    marked, line = start.started(work, held, task, words, plugin_root)
    if marked != held:
        kept.written(work, marked)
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


def _claims_made(steering: dict[str, Any], mark: str) -> bool:
    if "flows" not in steering:
        return mark in _MADE
    return (mark, stages.current_flow(steering).get("at")) in _MADE_IN_FLOW


def _lines(lines: list[str]) -> str:
    return "".join(f"{each}\n" for each in lines)


# The marks that claim each part made, which a part still marked to make belies: in a work with no
# flow, its stages; in a flow, the hand-over of development and tests, and the inspection's pass.
_MADE = {"trying", "inspected"}
_MADE_IN_FLOW = {("handed", "development-and-tests"), ("signed", "inspection")}
_SUBCOMMANDS: dict[str, tuple[Callable[[WorkPlace, list[str], str], Answer], int]] = {
    "aim": (_due, 2),
    "start": (_due, 3),
    "mark": (_due, 3),
    "due": (_due, 2),
}
