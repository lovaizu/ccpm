"""steering's command line, by which the orchestrator writes where the work stands and reads
what's due."""

from __future__ import annotations

import json
import os
from collections.abc import Callable, Sequence

import form
from fault import Answer, Wrong, answered
from host import Host
from place import WorkPlace, of_folder, version
from repository import todo

from steering import closed, designing, due, flow, kept, older, record, rounds, running, start, view

USAGE = """\
usage: steering aim <work>   (the aim on stdin)
       steering design <work> [<id>...]   (a new purpose, fact, or fault in words on stdin; the ids
                                           of the tasks that stand on what it breaks)
       steering plan <work>   (a new fact in words on stdin)
       steering start <work> <id>   (a Fix's problem in words on stdin)
       steering aside <work> <part>   (inspector, uat, or a name for another part that no task
                                       is; for that one, on stdin, `<name>: <what it's for>`)
       steering done <work> <part>   (a part that ended with nothing for rn's hook to take)
       steering stop <work>   (no part runs any more)
       steering mark <work> signed
       steering mark <work> answered   (nothing waits for the user any more)
       steering due <work>
       steering say <work>   (all that the user is to do now, on stdin, or empty where
                                that stays as the last message said it)
"""


def main(
    argv: Sequence[str], cwd: str, plugin_root: str, stdin: Callable[[], str], host: Host
) -> Answer:
    """No subcommand commits or pushes, as the orchestrator does so."""
    if not argv or not _takes(argv[0], len(argv)):
        return 2, "", USAGE
    if argv[0] == "mark" and argv[2] not in ("signed", "answered"):
        return 2, "", USAGE
    if argv[0] == "due":
        return answered("steering", lambda: _due(of_folder(cwd, argv[1]), plugin_root))
    writes: dict[str, Callable[[WorkPlace], Answer]] = {
        "aim": lambda work: _aim(work, plugin_root, stdin),
        "design": lambda work: _design(work, argv[2:], plugin_root, stdin),
        "plan": lambda work: _plan(work, plugin_root, stdin),
        "start": lambda work: _start(work, argv[2], plugin_root, stdin),
        "aside": lambda work: _aside(work, argv[2], plugin_root, stdin),
        "done": lambda work: _done(work, argv[2], plugin_root),
        "stop": lambda work: _stop(work, plugin_root),
        "mark": lambda work: (
            _mark(work, plugin_root, host) if argv[2] == "signed" else _answered(work, plugin_root)
        ),
        "say": lambda work: _say(work, plugin_root, stdin),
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
    schemas = _schemas(plugin_root)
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
    schemas = _schemas(plugin_root)
    try:
        aim = json.loads(stdin())
    except json.JSONDecodeError as error:
        raise Wrong(f"the aim isn't JSON: {error}") from None
    if isinstance(aim, dict) and "tasks" in aim:
        raise Wrong(
            "the aim gives tasks, which the planner alone plans; leave them out, and give what"
            " calls for a change of them by `steering plan`"
        )
    found = form.faults(aim, os.path.join(schemas, "aim.schema.json"))
    if found:
        raise Wrong("the aim leaves its schema, aim.schema.json: " + "; ".join(found))
    held = kept.held(work, schemas) if os.path.isfile(work.steering) else None
    steering = record.taken_in(held, aim)
    # A task in a stage that the flow leaves out isn't checked here, as only a plan can put it
    # right.
    flow.open_stage(steering["flow"])
    steering = flow.moved(steering)
    kept.written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, [], schemas, aim.get("closed", []))
    return 0, _due_lines(work, steering), ""


def _design(
    work: WorkPlace, broken: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
    # As for a plan, no design could mend this.
    flow.open_stage(held["flow"])
    fact = stdin().strip()
    if fact or broken:
        held = designing.with_fact(held, fact, broken)
    # The next architect gets what the one that runs didn't, and none starts before the user has
    # confirmed the purpose that a design rests on.
    if "architect" in running.ids(held) or "purpose" not in held:
        kept.written(work, held)
        return 0, _due_lines(work, held), ""
    steering = running.begun(designing.asked(held), "architect")
    os.makedirs(os.path.dirname(work.design), exist_ok=True)
    kept.written(work, steering)
    given = start.architect(work, steering["redesign"]["asked"])
    return 0, f"{given}\n{_due_lines(work, steering)}", ""


def _plan(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
    # A planner couldn't mend this, so it's refused before one starts.
    flow.open_stage(held["flow"])
    fact = stdin().strip()
    if fact:
        held = record.with_fact(held, fact)
    # The next planner gets what the one that runs didn't, and none starts before there's a design
    # that it plans along.
    if "planner" in running.ids(held) or not designing.stands(held):
        kept.written(work, held)
        return 0, _due_lines(work, held), ""
    steering = running.begun(record.asked(held), "planner")
    os.makedirs(os.path.dirname(work.plan), exist_ok=True)
    kept.written(work, steering)
    # What the last plan freed starts while the planner plans.
    due_now = _due_lines(work, steering)
    return 0, f"{start.planner(work, steering['asked'])}\n{due_now}", ""


def _aside(work: WorkPlace, part: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    known = {"inspector", "uat"}
    given = "" if part in known else stdin()
    kept.written(work, running.aside(held, part, given, known))
    return 0, "", ""


def _done(work: WorkPlace, part: str, plugin_root: str) -> Answer:
    steering = flow.moved(running.ended(kept.held(work, _schemas(plugin_root)), part))
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _stop(work: WorkPlace, plugin_root: str) -> Answer:
    steering = flow.moved(running.stopped(kept.held(work, _schemas(plugin_root))))
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _say(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    steering = flow.moved(kept.held(work, _schemas(plugin_root)))
    asks = stdin().strip()
    if asks:
        steering["asks"] = asks
    said = view.message(steering)
    steering.pop("untold", None)
    kept.written(work, steering)
    return 0, said, ""


def _answered(work: WorkPlace, plugin_root: str) -> Answer:
    steering = kept.held(work, _schemas(plugin_root))
    steering.pop("asks", None)
    kept.written(work, steering)
    return 0, "", ""


def _mark(work: WorkPlace, plugin_root: str, host: Host) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    steering = flow.moved(flow.signed(flow.moved(held)))
    left = todo.left(work.worktree, host)
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _start(work: WorkPlace, task: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    marked, line = start.started(work, held, task, stdin, plugin_root)
    if marked != held:
        kept.written(work, marked)
    return 0, line, ""


def _due(work: WorkPlace, plugin_root: str) -> Answer:
    _aligned(work, plugin_root)
    # A record of an older rn may stand at a word of the user's that no stage waits on now.
    return 0, _due_lines(work, flow.moved(kept.held(work, _schemas(plugin_root)))), ""


def _due_lines(work: WorkPlace, steering: record.Steering) -> str:
    begun = {each["id"] for each in steering["tasks"] if rounds.begun(work, each["id"])}
    return "".join(f"{each}\n" for each in due.due(steering, begun))


def _schemas(plugin_root: str) -> str:
    return os.path.join(plugin_root, "domain", "schemas")


def _takes(name: str, count: int) -> bool:
    return count > 1 if name == "design" else _ARGUMENTS.get(name) == count


_ARGUMENTS = {
    "aim": 2,
    "plan": 2,
    "start": 3,
    "aside": 3,
    "done": 3,
    "stop": 2,
    "mark": 3,
    "due": 2,
    "say": 2,
}
