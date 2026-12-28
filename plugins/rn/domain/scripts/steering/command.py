from __future__ import annotations

import json
import os
import shutil
from collections.abc import Callable, Sequence
from typing import NamedTuple

import form
import scratch
from fault import Answer, Wrong, answered
from host import Host
from place import WorkPlace, of_folder, schema_folder, version
from repository import todo

from steering import (
    aiming,
    closed,
    designing,
    due,
    flow,
    kept,
    older,
    pending,
    planning,
    progress,
    rounds,
    running,
    start,
    view,
)
from steering.designing import Steering
from steering.notices import (
    AGREED,
    AS_BEGUN,
    LEARNED,
    MERGE_ASKED,
    NOTHING_ASKED,
    OF_THEN,
    OPENS_WITH,
    THEIRS_GONE,
    TO_KNOW,
    UNSEEN,
)

USAGE = """\
usage: steering aim <work>   (the aim on stdin, as aim.schema.json says)
       steering design <work> [<id>...]   (on stdin, what's new for the architect; the ids of the
                                           tasks that stand on what it breaks, which wait)
       steering plan <work>   (on stdin, what's new for the decomposer)
       steering due <work>   (what can start or be settled now)
       steering settle <work> <number>   (on stdin, what the user decided of the question that `due`
                                          names `ask` by this number, with the answer that is
                                          recommended where one is, as only they can decide it)
       steering start <work> <part>...   (each as `due` names it; prints for each the agent, its
                                          model, and the prompt to start it with, as it stands;
                                          a fixer takes on stdin the problem to mend)
       steering weigh <work> <task> <next>   (what you make of its result, taken at once with no
                                              plan: completed, or who takes it next, generator,
                                              fixer, or refactorer)
       steering make <work> <part>...   (what you make by yourself: tasks that `due` names, or a
                                         part that no plan holds yet, by a name of your own, with
                                         `<name>: <what it's for>` on stdin, as the user sees them;
                                         again for one that runs, its words anew)
       steering aside <work> <part>   (another part that you start, such as a search, by a name of
                                       your own; on stdin as for `make`)
       steering done <work> <part>   (what you made, which closes its task, an aside that ended, or
                                      any part that failed or was stopped)
       steering stop <work>   (no part runs any more)
       steering say <work>   (prints the message for the user; on stdin, all that they're to do now,
                              what waits with whoever answers for them among it: for a choice, what
                              each option changes for them and which you recommend; or empty where
                              that stays as it was)
       steering mark <work> answered   (they've done it)
       steering mark <work> signed   (the inspection has passed; removes the work's `Scratch`)
"""


class _Call(NamedTuple):
    rest: Sequence[str]
    plugin_root: str
    stdin: Callable[[], str]
    host: Host


class _Subcommand(NamedTuple):
    run: Callable[[WorkPlace, _Call], Answer]
    takes: int
    or_more: bool = False
    writes: bool = True


def main(
    argv: Sequence[str], cwd: str, plugin_root: str, stdin: Callable[[], str], host: Host
) -> Answer:
    if not argv or not _takes(argv[0], argv[1:]):
        return 2, "", USAGE
    call = _Call(argv[2:], plugin_root, stdin, host)
    subcommand = _SUBCOMMANDS[argv[0]]

    def answer() -> Answer:
        work = of_folder(cwd, argv[1])
        if not subcommand.writes:
            return subcommand.run(work, call)
        return _alone(work, call, subcommand.run)

    return answered("steering", answer)


def _takes(name: str, given: Sequence[str]) -> bool:
    if name not in _SUBCOMMANDS:
        return False
    if name == "mark" and given[1:] not in (["signed"], ["answered"]):
        return False
    subcommand = _SUBCOMMANDS[name]
    return len(given) >= subcommand.takes if subcommand.or_more else len(given) == subcommand.takes


def _alone(work: WorkPlace, call: _Call, run: Callable[[WorkPlace, _Call], Answer]) -> Answer:
    with kept.alone(work):
        _aligned(work, call.plugin_root)
        return run(work, call)


def _aligned(work: WorkPlace, plugin_root: str) -> None:
    if not os.path.isfile(work.steering):
        return
    schemas = schema_folder(plugin_root)
    try:
        with open(work.steering, encoding="utf-8") as f:
            held = json.load(f)
    except json.JSONDecodeError as error:
        raise Wrong(f"{work.steering}: isn't JSON: {error}") from None
    now = version(plugin_root)
    if held.get("rn") == now:
        return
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
    schemas = schema_folder(plugin_root)
    try:
        aim = json.loads(stdin())
    except json.JSONDecodeError as error:
        raise Wrong(f"the aim isn't JSON: {error}") from None
    if isinstance(aim, dict) and "tasks" in aim:
        raise Wrong(
            "the aim gives tasks, which the decomposer alone plans; leave them out, and give what"
            " calls for a change of them by `steering plan`"
        )
    found = form.faults(aim, os.path.join(schemas, "aim.schema.json"))
    if found:
        raise Wrong("the aim leaves its schema, aim.schema.json: " + "; ".join(found))
    if "stories" not in aim.get("purpose", {"stories": []}):
        raise Wrong(
            "the purpose doesn't say which user stories the work serves; give in its `stories` each"
            " one, as the product holds it or as the work is to add it, or an empty list where the"
            " work changes nothing that a product's people do or get"
        )
    held = kept.held(work, schemas) if os.path.isfile(work.steering) else None
    steering = aiming.taken_in(held, aim)
    flow.open_phase(steering["flow"])
    steering = flow.advanced(steering)
    kept.written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, [], schemas, aim.get("closed", []))
    agreed = "phases" in aim.get("flow", {})
    gone = "".join(f"- {each}\n" for each in aiming.of_the_user_gone(held, steering))
    told = (AGREED if agreed else "") + (THEIRS_GONE + gone if gone else "")
    return 0, told + _due_lines(work, steering), ""


def _design(
    work: WorkPlace, broken: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    held = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    flow.open_phase(held["flow"])
    fact = stdin().strip()
    if not fact and not broken:
        raise Wrong("nothing new is given; give the architect what's new in words on stdin")
    steering = designing.with_fact(held, fact, broken)
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _settle(work: WorkPlace, number: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    steering = designing.settled(
        kept.held(work, schema_folder(plugin_root)), number, stdin().strip()
    )
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _plan(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    flow.open_phase(held["flow"])
    fact = stdin().strip()
    if not fact:
        raise Wrong("nothing new is given; give the decomposer what's new in words on stdin")
    steering = pending.with_fact(held, fact)
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _make(
    work: WorkPlace, parts: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    held = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    if all(each.isdigit() for each in parts):
        for each in parts:
            start.startable(work, held, each)
            if each in running.ids(held):
                raise Wrong(f"task {each} runs already; name one that `steering due` names")
        steering = running.tasks_made(held, parts)
    elif len(parts) == 1:
        steering = running.aside(held, parts[0], stdin(), phase="construction")
    else:
        raise Wrong("give the ids of tasks alone, or one part by a name of your own")
    kept.written(work, steering)
    return 0, _scratch(work, parts), ""


def _scratch(work: WorkPlace, parts: Sequence[str]) -> str:
    return "".join(f"Scratch: {scratch.given(work, each)}\n" for each in parts)


def _weigh(work: WorkPlace, task: str, says: str, plugin_root: str) -> Answer:
    held = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    if task not in {each["id"] for each in held["tasks"]}:
        raise Wrong(f"no task has the id {task!r}; give it as `steering due` names it")
    if task in running.ids(held):
        raise Wrong(
            f"task {task}'s role runs still; weigh it once it ends, or `steering done` it first"
            " where it failed"
        )
    stand = rounds.stands(work, held["tasks"])[task]
    steering, over = progress.weighed(held, task, says, stand)
    steering = flow.advanced(steering)
    kept.written(work, steering)
    schemas = schema_folder(plugin_root)
    closed.added(work, over, schemas)
    return _after(work, steering, schemas)


def _after(work: WorkPlace, steering: Steering, schemas: str) -> Answer:
    lines = _due_lines(work, steering)
    idle = all(each.startswith("waits\t") for each in lines.splitlines())
    told = _as_planned(work, steering, schemas) if idle else ""
    return 0, (MERGE_ASKED if _nears_the_merge(steering) else "") + lines, told


def _aside(work: WorkPlace, part: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = kept.held(work, schema_folder(plugin_root))
    kept.written(work, running.aside(held, part, stdin()))
    return 0, _scratch(work, [part]), ""


def _done(work: WorkPlace, part: str, plugin_root: str) -> Answer:
    held = kept.held(work, schema_folder(plugin_root))
    steering, over = running.ended(held, part), []
    if running.by_itself(held, part):
        steering, over = progress.made(steering, part)
    steering = flow.advanced(steering)
    kept.written(work, steering)
    schemas = schema_folder(plugin_root)
    closed.added(work, over, schemas)
    code, lines, told = _after(work, steering, schemas)
    if running.of_its_own(held, part):
        lines = LEARNED + lines
    return code, lines, told


def _stop(work: WorkPlace, plugin_root: str) -> Answer:
    schemas = schema_folder(plugin_root)
    steering = flow.advanced(running.stopped(kept.held(work, schemas)))
    kept.written(work, steering)
    return 0, _due_lines(work, steering), _as_planned(work, steering, schemas)


def _say(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    steering = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    asks = stdin().strip()
    if asks:
        steering["asks"] = asks
    undecided = _undecided(steering)
    if undecided and "asks" not in steering and not view.proposes(steering):
        raise Wrong(
            f"the user would read that nothing waits for them, while this does: {undecided}; run"
            " this again with the first that they can decide now on stdin, in their language"
        )
    said = view.message(steering)
    steering.pop("untold", None)
    kept.written(work, steering)
    told = UNSEEN + (OPENS_WITH if "asks" in steering else NOTHING_ASKED)
    if _nears_the_merge(steering):
        told += MERGE_ASKED
    named = [each["part"] for each in steering.get("running", []) if "name" in each]
    return 0, said, told + (AS_BEGUN.format(", ".join(named)) if named else "")


def _undecided(steering: Steering) -> str:
    return "; ".join(each["question"] for each in designing.undecided(steering))


def _nears_the_merge(steering: Steering) -> bool:
    return steering["flow"].get("at") in (None, "inspection") and not running.ids(steering)


def _answered(work: WorkPlace, plugin_root: str) -> Answer:
    steering = kept.held(work, schema_folder(plugin_root))
    steering.pop("asks", None)
    kept.written(work, steering)
    return 0, "", ""


def _mark(work: WorkPlace, plugin_root: str, host: Host) -> Answer:
    held = kept.held(work, schema_folder(plugin_root))
    undecided = _undecided(held)
    if undecided:
        raise Wrong(
            f"the work stands on what only the user decides, and they haven't yet: {undecided};"
            " ask them, then give each answer by `steering settle`"
        )
    steering = flow.advanced(flow.signed(flow.advanced(held)))
    left = todo.left(work.worktree, host)
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    scratch.removed(work)
    return 0, MERGE_ASKED + _due_lines(work, steering), ""


def _start(
    work: WorkPlace,
    parts: Sequence[str],
    plugin_root: str,
    stdin: Callable[[], str],
    host: Host,
) -> Answer:
    steering = flow.advanced(kept.held(work, schema_folder(plugin_root)))
    lines = []
    before = _folders(work, parts)
    try:
        for part in _rns_own_first(parts):
            steering, line = start.started(work, steering, part, stdin, plugin_root)
            start.keep_what_stood(work, steering, part, host)
            lines.append(line)
    except Wrong:
        for folder in _folders(work, parts) - before:
            shutil.rmtree(folder, ignore_errors=True)
        raise
    kept.written(work, flow.advanced(steering))
    return 0, "".join(lines), TO_KNOW if set(running.INSPECTS) & set(parts) else ""


def _rns_own_first(parts: Sequence[str]) -> list[str]:
    return sorted(parts, key=lambda each: (each not in running.OF_RN, parts.index(each)))


def _folders(work: WorkPlace, parts: Sequence[str]) -> set[str]:
    roots = [rounds.folder_of(work, each) for each in parts if each.isdigit()]
    inside = [each.path for root in roots if os.path.isdir(root) for each in os.scandir(root)]
    return {*(root for root in roots if os.path.isdir(root)), *inside}


def _due(work: WorkPlace, call: _Call) -> Answer:
    _aligned(work, call.plugin_root)
    schemas = schema_folder(call.plugin_root)
    steering = flow.advanced(kept.held(work, schemas))
    return 0, _due_lines(work, steering), _as_planned(work, steering, schemas)


def _as_planned(work: WorkPlace, steering: Steering, schemas: str) -> str:
    since = planning.completed_and_decided_since_the_plan(steering, closed.held(work, schemas))
    if since is None or not any(since) or not steering["tasks"]:
        return ""
    return OF_THEN.format(*since)


def _due_lines(work: WorkPlace, steering: Steering) -> str:
    begun = {each["id"] for each in steering["tasks"] if rounds.begun(work, each["id"])}
    return "".join(f"{each}\n" for each in due.due(steering, begun))


_SUBCOMMANDS = {
    "aim": _Subcommand(lambda work, call: _aim(work, call.plugin_root, call.stdin), 1),
    "design": _Subcommand(
        lambda work, call: _design(work, call.rest, call.plugin_root, call.stdin), 1, or_more=True
    ),
    "plan": _Subcommand(lambda work, call: _plan(work, call.plugin_root, call.stdin), 1),
    "due": _Subcommand(_due, 1, writes=False),
    "settle": _Subcommand(
        lambda work, call: _settle(work, call.rest[0], call.plugin_root, call.stdin), 2
    ),
    "start": _Subcommand(
        lambda work, call: _start(work, call.rest, call.plugin_root, call.stdin, call.host),
        2,
        or_more=True,
    ),
    "weigh": _Subcommand(
        lambda work, call: _weigh(work, call.rest[0], call.rest[1], call.plugin_root), 3
    ),
    "make": _Subcommand(
        lambda work, call: _make(work, call.rest, call.plugin_root, call.stdin), 2, or_more=True
    ),
    "aside": _Subcommand(
        lambda work, call: _aside(work, call.rest[0], call.plugin_root, call.stdin), 2
    ),
    "done": _Subcommand(lambda work, call: _done(work, call.rest[0], call.plugin_root), 2),
    "stop": _Subcommand(lambda work, call: _stop(work, call.plugin_root), 1),
    "mark": _Subcommand(
        lambda work, call: (
            _mark(work, call.plugin_root, call.host)
            if call.rest[0] == "signed"
            else _answered(work, call.plugin_root)
        ),
        2,
    ),
    "say": _Subcommand(lambda work, call: _say(work, call.plugin_root, call.stdin), 1),
}
