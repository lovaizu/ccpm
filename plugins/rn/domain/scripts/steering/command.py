"""steering's command line, by which the orchestrator writes where the work stands, reads what's
due, and keeps the journal."""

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

from steering import closed, due, flow, journal, kept, lasting, older, record, rounds, start

USAGE = """\
usage: steering aim <work>   (the aim on stdin)
       steering start <work> <id>   (a Fix's problem in words on stdin)
       steering mark <work> handed|signed
       steering due <work>
       steering note <work> said|course   (the words on stdin)
       steering journal <work>
"""


def main(
    argv: Sequence[str], cwd: str, plugin_root: str, stdin: Callable[[], str], host: Host
) -> Answer:
    """No subcommand commits or pushes, as the orchestrator does so at each role's end and at each
    other end of a purpose."""
    if not argv or _ARGUMENTS.get(argv[0]) != len(argv):
        return 2, "", USAGE
    if argv[0] == "due":
        return answered("steering", lambda: _due(of_folder(cwd, argv[1]), plugin_root))
    if argv[0] == "journal":
        return answered("steering", lambda: _journal(of_folder(cwd, argv[1]), plugin_root))
    writes: dict[str, Callable[[WorkPlace], Answer]] = {
        "aim": lambda work: _aim(work, plugin_root, stdin),
        "start": lambda work: _start(work, argv[2], plugin_root, stdin),
        "mark": lambda work: _mark(work, argv[2], plugin_root, host),
        "note": lambda work: _note(work, argv[2], plugin_root, stdin),
    }
    return answered("steering", lambda: _alone(argv[1], cwd, plugin_root, writes[argv[0]]))


def _alone(folder: str, cwd: str, plugin_root: str, write: Callable[[WorkPlace], Answer]) -> Answer:
    work = of_folder(cwd, folder)
    with kept.alone(work):
        _aligned(work, plugin_root)
        return write(work)


def _aligned(work: WorkPlace, plugin_root: str) -> None:
    """So that no step meets a record that another rn wrote in another form part way."""
    if not os.path.isfile(work.steering):
        return
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        with open(work.steering, encoding="utf-8") as f:
            held = json.load(f)
    except json.JSONDecodeError as error:
        raise Wrong(f"{work.steering}: isn't JSON: {error}") from None
    now = version(plugin_root)
    if held.get("rn") == now:
        return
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


def _aim(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        aim = json.loads(stdin())
    except json.JSONDecodeError as error:
        raise Wrong(f"the aim isn't JSON: {error}") from None
    found = form.faults(aim, os.path.join(schemas, "aim.schema.json"))
    if found:
        raise Wrong("the aim leaves its schema, aim.schema.json: " + "; ".join(found))
    held = kept.held(work, schemas) if os.path.isfile(work.steering) else None
    steering, ended = record.taken_in(held, aim, closed.held(work, schemas))
    steering = flow.moved(flow.staged(steering))
    kept.written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, ended, schemas)
    return 0, _lines(due.due(steering)), ""


def _mark(work: WorkPlace, mark: str, plugin_root: str, host: Host) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    held = kept.held(work, schemas)
    steering = flow.moved(flow.signed(held, mark))
    claims_made = (mark, held["flow"].get("at")) in _MADE
    left = todo.left(work.worktree, host) if claims_made else []
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    return 0, _lines(due.due(steering)), ""


def _start(work: WorkPlace, task: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    held = kept.held(work, schemas)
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


def _note(work: WorkPlace, kind: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    schemas = os.path.join(plugin_root, "domain", "schemas")
    lasting.open_for(kept.held(work, schemas)["flow"])
    journal.added(work, kind, stdin(), schemas)
    return 0, "", ""


def _journal(work: WorkPlace, plugin_root: str) -> Answer:
    _aligned(work, plugin_root)
    return 0, journal.shown(work, os.path.join(plugin_root, "domain", "schemas")), ""


def _due(work: WorkPlace, plugin_root: str) -> Answer:
    _aligned(work, plugin_root)
    schemas = os.path.join(plugin_root, "domain", "schemas")
    return 0, _lines(due.due(kept.held(work, schemas))), ""


def _lines(lines: list[str]) -> str:
    return "".join(f"{each}\n" for each in lines)


# The marks that claim each part made, which a part still marked to make belies.
_MADE = {("handed", "development-and-tests"), ("signed", "inspection")}
_ARGUMENTS = {"aim": 2, "start": 3, "mark": 3, "due": 2, "note": 3, "journal": 2}
