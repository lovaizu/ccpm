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
    findings,
    flow,
    kept,
    older,
    pending,
    planning,
    progress,
    rounds,
    running,
    start,
    unseen,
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
                                              fixer, refactorer, or evaluator)
       steering weigh <work> <finding>... <mended|left>   (what became of the findings that `due`
                                                           names, one answer for all that share it;
                                                           for left, on stdin, what stays as it is
                                                           and why, as the user reads it)
       steering make <work> <task>...   (what you make by yourself of the tasks that `due` names;
                                         prints for each the best practice to make it by)
       steering make <work> <part> <kind>   (a part that no plan holds yet, by a name of your own,
                                             and the kind of what it makes, such as code, with
                                             `<name>: <what it's for>` on stdin, as the user sees
                                             them; prints the same; again for one that runs, its
                                             words anew)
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

    @property
    def schemas(self) -> str:
        return schema_folder(self.plugin_root)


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


def _aim(work: WorkPlace, call: _Call) -> Answer:
    schemas = call.schemas
    try:
        aim = json.loads(call.stdin())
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
    held = kept.held(work, schemas) if os.path.isfile(work.steering) else None
    steering = aiming.taken_in(held, aim)
    flow.open_phase(steering["flow"])
    steering = flow.advanced(steering)
    kept.written(work, {**steering, "rn": version(call.plugin_root)})
    closed.added(work, [], schemas, aim.get("closed", []))
    agreed = "phases" in aim.get("flow", {})
    gone = "".join(f"- {each}\n" for each in aiming.of_the_user_gone(held, steering))
    told = (AGREED if agreed else "") + (THEIRS_GONE + gone if gone else "")
    return 0, told + _due_lines(work, steering, call.host), ""


def _design(work: WorkPlace, call: _Call) -> Answer:
    held = flow.advanced(kept.held(work, call.schemas))
    flow.open_phase(held["flow"])
    fact, broken = call.stdin().strip(), call.rest
    if not fact and not broken:
        raise Wrong("nothing new is given; give the architect what's new in words on stdin")
    steering = designing.with_fact(held, fact, broken)
    kept.written(work, steering)
    return 0, _due_lines(work, steering, call.host), ""


def _settle(work: WorkPlace, call: _Call) -> Answer:
    number = call.rest[0]
    steering = designing.settled(kept.held(work, call.schemas), number, call.stdin().strip())
    kept.written(work, steering)
    return 0, _due_lines(work, steering, call.host), ""


def _plan(work: WorkPlace, call: _Call) -> Answer:
    held = flow.advanced(kept.held(work, call.schemas))
    flow.open_phase(held["flow"])
    fact = call.stdin().strip()
    if not fact:
        raise Wrong("nothing new is given; give the decomposer what's new in words on stdin")
    steering = pending.with_fact(held, fact)
    kept.written(work, steering)
    return 0, _due_lines(work, steering, call.host), ""


def _make(work: WorkPlace, call: _Call) -> Answer:
    held = flow.advanced(kept.held(work, call.schemas))
    parts = call.rest
    if all(each.isdigit() for each in parts):
        for each in parts:
            start.startable(work, held, each)
            if each in running.ids(held):
                raise Wrong(f"task {each} runs already; name one that `steering due` names")
        by = {each: start.of_a_task(work, call.plugin_root, held, each) for each in parts}
        steering = running.tasks_made(held, parts)
    elif len(parts) == 2 and not any(each.isdigit() for each in parts):
        part, kind = parts
        by = {part: [("Best practice", start.of_a_kind(work, call.plugin_root, kind))]}
        steering = running.aside(held, part, call.stdin(), phase="construction")
        steering["made"] = [*dict.fromkeys([*steering.get("made", []), kind])]
    else:
        raise Wrong(
            "give the ids of tasks alone, or one part by a name of your own, then the kind of"
            " what it makes, such as code"
        )
    kept.written(work, steering)
    lines = [
        _scratch(work, [part]) + "".join(f"{name}: {path}\n" for name, path in practices)
        for part, practices in by.items()
    ]
    return 0, "".join(lines), ""


def _scratch(work: WorkPlace, parts: Sequence[str]) -> str:
    return "".join(f"Scratch: {scratch.given(work, each)}\n" for each in parts)


def _weigh(work: WorkPlace, call: _Call) -> Answer:
    held = flow.advanced(kept.held(work, call.schemas))
    *found, says = call.rest
    if findings.names(held, found) or says in findings.SETTLES:
        steering = findings.settled(held, found, says, call.stdin() if says == "left" else "")
        kept.written(work, steering)
        return _after(work, steering, call)
    if len(found) != 1:
        raise Wrong("give one task, or the findings that one answer settles")
    task = found[0]
    progress.task_of(held, task)
    if task in running.ids(held):
        raise Wrong(
            f"task {task}'s role runs still; weigh it once it ends, or `steering done` it first"
            " where it failed"
        )
    stand = rounds.stands(work, held["tasks"])[task]
    steering, over = progress.weighed(held, task, says, stand)
    steering = flow.advanced(steering)
    kept.written(work, steering)
    closed.added(work, over, call.schemas)
    return _after(work, steering, call)


def _after(work: WorkPlace, steering: Steering, call: _Call) -> Answer:
    lines = _due_lines(work, steering, call.host)
    idle = all(each.startswith("waits\t") for each in lines.splitlines())
    told = _as_planned(work, steering, call.schemas) if idle else ""
    return 0, (MERGE_ASKED if _nears_the_merge(steering) else "") + lines, told


def _aside(work: WorkPlace, call: _Call) -> Answer:
    held = kept.held(work, call.schemas)
    part = call.rest[0]
    kept.written(work, running.aside(held, part, call.stdin()))
    return 0, _scratch(work, [part]), ""


def _done(work: WorkPlace, call: _Call) -> Answer:
    held = kept.held(work, call.schemas)
    part = call.rest[0]
    steering, over = running.ended(held, part), []
    if running.by_itself(held, part):
        steering, over = progress.made(steering, part)
    steering = flow.advanced(steering)
    kept.written(work, steering)
    closed.added(work, over, call.schemas)
    code, lines, told = _after(work, steering, call)
    if running.of_its_own(held, part):
        lines = LEARNED + lines
    return code, lines, told


def _stop(work: WorkPlace, call: _Call) -> Answer:
    schemas = call.schemas
    steering = flow.advanced(running.stopped(kept.held(work, schemas)))
    kept.written(work, steering)
    return (0, _due_lines(work, steering, call.host), _as_planned(work, steering, schemas))


def _say(work: WorkPlace, call: _Call) -> Answer:
    steering = flow.advanced(kept.held(work, call.schemas))
    asks = call.stdin().strip()
    if asks:
        steering["asks"] = asks
    undecided = _undecided(steering)
    if undecided and "asks" not in steering and not view.proposes(steering):
        raise Wrong(
            f"the user would read that nothing waits for them, while this does: {undecided}; run"
            " this again with the first that they can decide now on stdin, in their language"
        )
    said = view.message(steering, _seen(work, steering, call.host))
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


def _mark(work: WorkPlace, call: _Call) -> Answer:
    return _signed(work, call) if call.rest[0] == "signed" else _answered(work, call)


def _answered(work: WorkPlace, call: _Call) -> Answer:
    steering = kept.held(work, call.schemas)
    steering.pop("asks", None)
    kept.written(work, steering)
    return 0, "", ""


def _signed(work: WorkPlace, call: _Call) -> Answer:
    held = kept.held(work, call.schemas)
    undecided = _undecided(held)
    if undecided:
        raise Wrong(
            f"the work stands on what only the user decides, and they haven't yet: {undecided};"
            " ask them, then give each answer by `steering settle`"
        )
    steering = flow.advanced(flow.signed(flow.advanced(held)))
    if "findings" in held:
        waiting = "; ".join(findings.lines(held))
        raise Wrong(f"no one has said by `steering weigh` what became of a finding: {waiting}")
    changed = unseen.left(work, held, call.host)
    if changed:
        raise Wrong(
            f"no one but its maker has met what changed since the inspection: {', '.join(changed)};"
            " start the inspector again, which reads that alone"
        )
    left = todo.left(work.worktree, call.host)
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    scratch.removed(work)
    return 0, MERGE_ASKED + _due_lines(work, steering, call.host), ""


def _start(work: WorkPlace, call: _Call) -> Answer:
    steering = flow.advanced(kept.held(work, call.schemas))
    parts = call.rest
    lines = []
    before = _folders(work, parts)
    try:
        for part in _rns_own_first(parts):
            if part in running.INSPECTS:
                steering, line = start.inspection_started(
                    work, steering, part, call.plugin_root, call.host
                )
            else:
                steering, line = start.started(work, steering, part, call.stdin, call.plugin_root)
            start.keep_what_stood(work, steering, part, call.host)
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
    steering = flow.advanced(kept.held(work, call.schemas))
    return (0, _due_lines(work, steering, call.host), _as_planned(work, steering, call.schemas))


def _as_planned(work: WorkPlace, steering: Steering, schemas: str) -> str:
    since = planning.completed_and_decided_since_the_plan(steering, closed.held(work, schemas))
    if since is None or not any(since) or not steering["tasks"]:
        return ""
    return OF_THEN.format(*since)


def _seen(work: WorkPlace, steering: Steering, host: Host) -> bool:
    return unseen.left(work, steering, host) == []


def _due_lines(work: WorkPlace, steering: Steering, host: Host) -> str:
    begun = {each["id"] for each in steering["tasks"] if rounds.begun(work, each["id"])}
    return "".join(f"{each}\n" for each in due.due(steering, begun, _seen(work, steering, host)))


_SUBCOMMANDS = {
    "aim": _Subcommand(_aim, 1),
    "design": _Subcommand(_design, 1, or_more=True),
    "plan": _Subcommand(_plan, 1),
    "due": _Subcommand(_due, 1, writes=False),
    "settle": _Subcommand(_settle, 2),
    "start": _Subcommand(_start, 2, or_more=True),
    "weigh": _Subcommand(_weigh, 3, or_more=True),
    "make": _Subcommand(_make, 2, or_more=True),
    "aside": _Subcommand(_aside, 2),
    "done": _Subcommand(_done, 2),
    "stop": _Subcommand(_stop, 1),
    "mark": _Subcommand(_mark, 2),
    "say": _Subcommand(_say, 1),
}
