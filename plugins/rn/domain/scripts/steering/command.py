"""steering's command line, by which the orchestrator writes where the work stands and reads
what's due."""

from __future__ import annotations

import json
import os
import shutil
from collections.abc import Callable, Sequence

import form
import scratch
from fault import Answer, Wrong, answered
from host import Host
from place import WorkPlace, of_folder, version
from repository import todo

from steering import closed, designing, due, flow, kept, older, record, rounds, running, start, view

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


# An AI that ran the command took the user to have read what it printed, or ended its turn with a
# summary of its own, which left out what waited for them.
UNSEEN = (
    "The user hasn't seen this yet, as what a command prints stays with you. They look at what your"
    " last turn ended with, so while the work goes on this alone is what each turn ends with, as it"
    " stands then: words of your own before it, or in its place, hide what waits for them.\n"
)
# Each stays true to a reader only as long as the record is, and an AI that had asked something, or
# had met a result, went on without a look at what the message still said.
NOTHING_ASKED = (
    "It tells them that nothing waits for an answer. Where a question or a request of yours does,"
    " with them or with whoever answers for them, first run this again with it on stdin, whole"
    " enough to decide from it alone, as neither they nor whoever goes on from the record would"
    " else know of it.\n"
)
# The record reads as settled, so an AI that took it over went on with its next line, though what
# was learned since spoke against it.
OF_THEN = (
    "This is the plan as it was made, before {} of its tasks completed and {} more decisions were"
    " taken. What waits, and what's tried next, stands as it looked then: no part of rn has asked"
    " since whether it's still the soonest.\n"
)
# These were tried one after another, and the repository's own checks last of all, so the merge
# waited for the sum of them.
TO_KNOW = (
    "The merge waits for the slowest of all that has to be known before it: this, and whatever else"
    " it rests on, such as the whole of the repository's own checks. None of it waits for another."
    " Each tells of the work as it stands now, and nothing of what's mended after.\n"
)
# One opened as the inspection began left the reviewer nothing to read and had CI start last.
AGREED = (
    "The work is under way. With its pull request open as a draft from now on, they can read it as"
    " it grows, and CI runs beside the making in place of after it.\n"
)
# An AI wrote anew what the user had decided under an older rn, and went on by its own words.
THEIRS_GONE = (
    "This aim leaves out or changes decisions that name the user. What they decided holds until"
    " they say otherwise, so unless their own words changed it, give it back by another aim:\n"
)
# In what the command answers with, as an AI threw away what it printed beside that.
# A conversation cut off had kept what its own trial showed to itself, so the next made the trial
# again, and what a user should have weighed before the merge was left out, as it was only read.
LEARNED = (
    "What this showed, and what any part found that you leave as it is, stands in this conversation"
    " alone until `decisions` holds it, for whoever goes on from the record and for the merge's"
    " request.\n"
)
MERGE_ASKED = (
    "The work stands at its inspection, and no part of it runs now. Its merge goes by whether the"
    " acceptance test found the people it's for closer to the work's purpose than without it. Where"
    " it didn't, give what it saw by `steering plan`, or by `steering design` where that breaks the"
    " design, and ask for no merge. Where it did, and the product has a user interface, they try it"
    " themselves before they're asked for the merge. Where they're asked for its"
    " merge, they decide on it from this alone: first what changes for the people it's for; what"
    " was tried in those people's place, what they reached by it, and what a new try showed after a"
    " mend; how far that reaches the purpose, and where it falls short; then what's weak in it. The"
    " steps that it went through, such as a review or a check that passed, they've left to you. The"
    " pull request is a draft until they mark it ready. What's"
    " said has to be known of the work as the remote holds it now, not as it was before the last"
    " mend, and whatever you or a part of yours left behind is yours to clear, never theirs.\n"
)
# A message that opened with nothing to do hid the question under it.
OPENS_WITH = (
    "Whatever waits for an answer, they look at its first words to see whether they're to do"
    " something and what waits: so it opens with what's to be decided, and, where another answers"
    " for them, with who that is. It holds one decision, as two at once slow both.\n"
)
AS_BEGUN = (
    "It gives {} as said when last named. Where a result has since changed what one is for, first"
    " say it anew by `steering make` or `steering aside`, then run this again.\n"
)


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
        "settle": lambda work: _settle(work, argv[2], plugin_root, stdin),
        "start": lambda work: _start(work, argv[2:], plugin_root, stdin),
        "weigh": lambda work: _weigh(work, argv[2], argv[3], plugin_root),
        "make": lambda work: _make(work, argv[2:], plugin_root, stdin),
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
            "the aim gives tasks, which the decomposer alone plans; leave them out, and give what"
            " calls for a change of them by `steering plan`"
        )
    found = form.faults(aim, os.path.join(schemas, "aim.schema.json"))
    if found:
        raise Wrong("the aim leaves its schema, aim.schema.json: " + "; ".join(found))
    held = kept.held(work, schemas) if os.path.isfile(work.steering) else None
    steering = record.taken_in(held, aim)
    # A task in a phase that the flow leaves out isn't checked here, as only a plan can put it
    # right.
    flow.open_phase(steering["flow"])
    steering = flow.moved(steering)
    kept.written(work, {**steering, "rn": version(plugin_root)})
    closed.added(work, [], schemas, aim.get("closed", []))
    agreed = "phases" in aim.get("flow", {})
    gone = "".join(f"- {each}\n" for each in record.of_the_user_gone(held, steering))
    told = (AGREED if agreed else "") + (THEIRS_GONE + gone if gone else "")
    return 0, told + _due_lines(work, steering), ""


def _design(
    work: WorkPlace, broken: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
    # As for a plan, no design could mend this.
    flow.open_phase(held["flow"])
    fact = stdin().strip()
    if not fact and not broken:
        raise Wrong("nothing new is given; give the architect what's new in words on stdin")
    steering = designing.with_fact(held, fact, broken)
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _settle(work: WorkPlace, number: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    steering = designing.settled(kept.held(work, _schemas(plugin_root)), number, stdin().strip())
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _plan(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
    # A decomposer couldn't mend this, so it's refused before one starts.
    flow.open_phase(held["flow"])
    fact = stdin().strip()
    if not fact:
        raise Wrong("nothing new is given; give the decomposer what's new in words on stdin")
    steering = record.with_fact(held, fact)
    kept.written(work, steering)
    return 0, _due_lines(work, steering), ""


def _make(
    work: WorkPlace, parts: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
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
    held = flow.moved(kept.held(work, _schemas(plugin_root)))
    if task not in {each["id"] for each in held["tasks"]}:
        raise Wrong(f"no task has the id {task!r}; give it as `steering due` names it")
    if task in running.ids(held):
        raise Wrong(
            f"task {task}'s role runs still; weigh it once it ends, or `steering done` it first"
            " where it failed"
        )
    stand = rounds.stands(work, held["tasks"])[task]
    steering, over = record.weighed(held, task, says, stand)
    steering = flow.moved(steering)
    kept.written(work, steering)
    schemas = _schemas(plugin_root)
    closed.added(work, over, schemas)
    return _after(work, steering, schemas)


def _after(work: WorkPlace, steering: record.Steering, schemas: str) -> Answer:
    """Once a part has ended, what comes next, with what the merge's request holds told before it's
    written."""
    lines = _due_lines(work, steering)
    idle = all(each.startswith("waits\t") for each in lines.splitlines())
    told = _as_planned(work, steering, schemas) if idle else ""
    return 0, (MERGE_ASKED if _nears_the_merge(steering) else "") + lines, told


def _aside(work: WorkPlace, part: str, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    kept.written(work, running.aside(held, part, stdin()))
    return 0, _scratch(work, [part]), ""


def _done(work: WorkPlace, part: str, plugin_root: str) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    steering, over = running.ended(held, part), []
    if running.by_itself(held, part):
        steering, over = record.made(steering, part)
    steering = flow.moved(steering)
    kept.written(work, steering)
    schemas = _schemas(plugin_root)
    closed.added(work, over, schemas)
    code, lines, told = _after(work, steering, schemas)
    if running.of_its_own(held, part):
        lines = LEARNED + lines
    return code, lines, told


def _stop(work: WorkPlace, plugin_root: str) -> Answer:
    schemas = _schemas(plugin_root)
    steering = flow.moved(running.stopped(kept.held(work, schemas)))
    kept.written(work, steering)
    return 0, _due_lines(work, steering), _as_planned(work, steering, schemas)


def _say(work: WorkPlace, plugin_root: str, stdin: Callable[[], str]) -> Answer:
    steering = flow.moved(kept.held(work, _schemas(plugin_root)))
    asks = stdin().strip()
    if asks:
        steering["asks"] = asks
    undecided = _undecided(steering)
    # They read that nothing waited for them, while it did.
    if undecided and "asks" not in steering and not view.proposes(steering):
        raise Wrong(
            f"the user would read that nothing waits for them, while this does: {undecided}; run"
            " this again with the first that they can decide now on stdin, in their language"
        )
    said = view.message(steering)
    steering.pop("untold", None)
    kept.written(work, steering)
    # Apart from the message, and told where it's needed.
    told = UNSEEN + (OPENS_WITH if "asks" in steering else NOTHING_ASKED)
    if _nears_the_merge(steering):
        told += MERGE_ASKED
    named = [each["part"] for each in steering.get("running", []) if "name" in each]
    return 0, said, told + (AS_BEGUN.format(", ".join(named)) if named else "")


def _undecided(steering: record.Steering) -> str:
    return "; ".join(each["question"] for each in designing.undecided(steering))


def _nears_the_merge(steering: record.Steering) -> bool:
    return steering["flow"].get("at") in (None, "inspection") and not running.ids(steering)


def _answered(work: WorkPlace, plugin_root: str) -> Answer:
    steering = kept.held(work, _schemas(plugin_root))
    steering.pop("asks", None)
    kept.written(work, steering)
    return 0, "", ""


def _mark(work: WorkPlace, plugin_root: str, host: Host) -> Answer:
    held = kept.held(work, _schemas(plugin_root))
    undecided = _undecided(held)
    if undecided:
        raise Wrong(
            f"the work stands on what only the user decides, and they haven't yet: {undecided};"
            " ask them, then give each answer by `steering settle`"
        )
    steering = flow.moved(flow.signed(flow.moved(held)))
    left = todo.left(work.worktree, host)
    if left:
        places = "; ".join(left)
        raise Wrong(f"the work has a part still to make, marked `{todo.MARK}`, at {places}")
    kept.written(work, steering)
    scratch.removed(work)
    return 0, MERGE_ASKED + _due_lines(work, steering), ""


def _start(
    work: WorkPlace, parts: Sequence[str], plugin_root: str, stdin: Callable[[], str]
) -> Answer:
    """All or none, as a part marked as running that the answer doesn't name would never start."""
    steering = flow.moved(kept.held(work, _schemas(plugin_root)))
    lines = []
    before = _folders(work, parts)
    try:
        # A task waits while a design or a plan is due, so those that make them start first.
        for part in sorted(parts, key=lambda each: (each not in running.OF_RN, parts.index(each))):
            steering, line = start.started(work, steering, part, stdin, plugin_root)
            lines.append(line)
    except Wrong:
        # A task with a folder of its own counts as begun, so none stays of a start refused.
        for folder in _folders(work, parts) - before:
            shutil.rmtree(folder, ignore_errors=True)
        raise
    kept.written(work, flow.moved(steering))
    return 0, "".join(lines), TO_KNOW if running.INSPECTS & set(parts) else ""


def _folders(work: WorkPlace, parts: Sequence[str]) -> set[str]:
    """Each task's own, and those of its Rounds."""
    roots = [rounds.folder_of(work, each) for each in parts if each.isdigit()]
    inside = [each.path for root in roots if os.path.isdir(root) for each in os.scandir(root)]
    return {*(root for root in roots if os.path.isdir(root)), *inside}


def _due(work: WorkPlace, plugin_root: str) -> Answer:
    _aligned(work, plugin_root)
    # A record of an older rn may stand at a word of the user's that no phase waits on now.
    schemas = _schemas(plugin_root)
    steering = flow.moved(kept.held(work, schemas))
    return 0, _due_lines(work, steering), _as_planned(work, steering, schemas)


def _as_planned(work: WorkPlace, steering: record.Steering, schemas: str) -> str:
    """Told where the orchestrator looks at what's next, or a step frees nothing, not after each
    step, as a plan asked about at each small one would never be carried out."""
    since = record.learned(steering, closed.held(work, schemas))
    if since is None or not any(since) or not steering["tasks"]:
        return ""
    return OF_THEN.format(*since)


def _due_lines(work: WorkPlace, steering: record.Steering) -> str:
    begun = {each["id"] for each in steering["tasks"] if rounds.begun(work, each["id"])}
    return "".join(f"{each}\n" for each in due.due(steering, begun))


def _schemas(plugin_root: str) -> str:
    return os.path.join(plugin_root, "domain", "schemas")


def _takes(name: str, count: int) -> bool:
    least = _AT_LEAST.get(name)
    return count >= least if least else _ARGUMENTS.get(name) == count


# Those that take any number of ids or parts.
_AT_LEAST = {"design": 2, "start": 3, "make": 3}
_ARGUMENTS = {
    "aim": 2,
    "plan": 2,
    "aside": 3,
    "settle": 3,
    "weigh": 4,
    "done": 3,
    "stop": 2,
    "mark": 3,
    "due": 2,
    "say": 2,
}
