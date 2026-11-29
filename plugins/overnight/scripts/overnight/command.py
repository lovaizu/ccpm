"""The command line of `overnight`: the options it takes, how it checks them, and what it prints as
it adds a work to the queue, or resumes the queue, and has the queue run apart from the session
that starts it."""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, time, timedelta

from overnight import queue, record, runner, work

# The retries of a work where the user gives no count: with the waits of the work module, 14 retries
# wait 12 hours and 15 minutes in all, a night after any stop, past the 5-hour limit and a weekly
# limit that lifts within it.
RETRIES = 14
# What the queue's own process runs: overnight's code from `scripts/`, its one argument, and the
# runner module's main, so that it finds the code wherever the plugin lies.
_RUNNER = "import sys; sys.path.insert(0, sys.argv[1]); from overnight import runner; runner.main()"
# A time of day as `--at` takes it: HH:MM, from 00:00 to 23:59, each part of two digits.
_AT = re.compile(r"([01][0-9]|2[0-3]):([0-5][0-9])")


def main(argv: list[str], root: str) -> None:
    """Runs `overnight` with `argv`, the arguments after its name, for the plugin in the folder
    `root`. With a prompt, adds the work that the arguments give to the end of the queue, with the
    start time that starts_at gives for its `--at`, or none, and prints its ID and folder: that it
    waits to start at its start time and date, where that time hasn't come; else that it waits its
    turn, where runner.startable, given the works of the queue that haven't ended, wouldn't start
    it now, as the queue's count of works before it can start now or one before it runs in its
    folder; else that it started; then the record folder that holds its state and log. With no
    argument but `--jobs`, if any, prints how many works the queue holds, so that a stopped queue
    goes on. Either way, has the queue keep the count that `--jobs` gives for the works after it,
    where it's given, and has the queue run in a process of its own, in a session of its own, so
    that closing Claude Code doesn't stop it, where the queue holds a work and no other runs it,
    and returns at once. With `--version` or `--help`, prints the plugin's version or every
    option, and exits 0 by SystemExit. Where an argument is wrong, such as a prompt or
    `--allowed-tools` of blanks alone, a `--jobs` below 1, an option of a work with no prompt, or
    no `claude` on the PATH, prints what to fix on stderr and exits 2 by SystemExit before it
    changes anything."""
    parser = _parser(_version(root))
    args = parser.parse_args(argv)
    if args.prompt is None:
        if (args.dir, args.allowed_tools, args.retries, args.at) != (None,) * 4:
            parser.error(
                "the prompt is missing: say what the work is, or give no option but --jobs to"
                " resume the queue"
            )
        _need_claude(parser)
        _resume(root, args.jobs)
        return
    _add(root, parser, args)


def starts_at(at: time, now: datetime) -> datetime:
    """The moment that a work given `--at` `at`, a time of day in the computer's local time, at the
    moment `now` starts at: the next time the clock reads `at`, in hours and minutes. That is `at`
    on the day of `now` where the clock reads `at` now or later that day, so that `at` of the
    minute that the clock reads has come, else `at` on the day after."""
    today = datetime.combine(now.date(), at)
    if today < now.replace(second=0, microsecond=0):
        return today + timedelta(days=1)
    return today


def _add(root: str, parser: argparse.ArgumentParser, args: argparse.Namespace) -> None:
    """Adds the work that `args` give to the end of the queue, has the queue run, and prints
    whether the work waits for its start time, waits its turn, or started, and where its state and
    log are."""
    now = datetime.now()
    entry = _entry(parser, args, now)
    with queue.held() as held:
        _keep(held, args.jobs)
        held.entries.append(entry)
        # No work is given as running, as the works that run are among those that haven't ended,
        # all before this one in the order added, so that they take the count and their folders
        # first.
        starts = entry in runner.startable(_unended(held.entries), held.jobs, [], now)
        _run_queue(root, held.entries)
    work_id = record.work_id(entry.record_dir)
    start_time = entry.start_time
    if start_time is not None and not entry.has_come(now):
        when = f"{start_time:%H:%M} on {start_time:%B} {start_time.day}"
        print(f"overnight: work {work_id} waits to start at {when}, to run in {entry.work.dir}")
    elif not starts:
        print(f"overnight: work {work_id} waits its turn, to run in {entry.work.dir}")
    else:
        print(f"overnight: work {work_id} started in {entry.work.dir}")
    print(f"overnight: state and log in {entry.record_dir}/")


def _entry(parser: argparse.ArgumentParser, args: argparse.Namespace, now: datetime) -> queue.Entry:
    """The work that `args` give at `now`, in a new record folder, once each argument is
    checked."""
    work_dir = os.path.abspath(args.dir or ".")
    if not os.path.isdir(work_dir):
        parser.error(f"--dir {args.dir}: no such folder")
    if args.allowed_tools is None:
        parser.error("the following arguments are required: --allowed-tools")
    if not args.allowed_tools.strip():
        parser.error("--allowed-tools is empty: name the tools that Claude may use for the work")
    if not args.prompt.strip():
        parser.error("the prompt is empty: say what the work is")
    _need_claude(parser)
    retries = RETRIES if args.retries is None else args.retries
    work_ = work.Work(work_dir, args.allowed_tools, args.prompt, retries)
    start_time = None if args.at is None else starts_at(args.at, now)
    return queue.Entry(record.start(now, work_dir), work_, start_time)


def _need_claude(parser: argparse.ArgumentParser) -> None:
    if shutil.which("claude") is None:
        parser.error("no claude is on the PATH: install Claude Code, or add its folder to the PATH")


def _resume(root: str, jobs: int | None) -> None:
    """Has the queue keep `jobs`, where it isn't None, and go on, and prints how many works it
    holds."""
    with queue.held() as held:
        _keep(held, jobs)
        count = len(_unended(held.entries))
        if count:
            _run_queue(root, held.entries)
    if count == 0:
        print("overnight: the queue holds no work")
    else:
        print(f"overnight: the queue goes on with {count} work{'' if count == 1 else 's'}")


def _keep(held: queue.Queue, jobs: int | None) -> None:
    """Has `held` run `jobs` works at once, where it isn't None, for the works after it."""
    if jobs is not None:
        held.jobs = jobs


def _unended(entries: list[queue.Entry]) -> list[queue.Entry]:
    """The works of `entries` that haven't ended, in their order."""
    return [entry for entry in entries if not record.read(entry.record_dir).ended]


def _run_queue(root: str, entries: list[queue.Entry]) -> None:
    """Starts the queue's runner in a process and a session of its own, its errors before it takes
    a work going to the log of the queue's first work, `entries[0]`."""
    with open(os.path.join(entries[0].record_dir, record.LOG), "a", encoding="utf-8") as log:
        subprocess.Popen(
            [sys.executable, "-c", _RUNNER, os.path.join(root, "scripts")],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=log,
            start_new_session=True,
        )


def _parser(version: str) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="overnight",
        description="Adds a work to overnight's queue, whose works run through `claude -p` apart"
        " from Claude Code, up to the queue's count at once, each retried in the same conversation"
        " after the usage limit or an error stops it.",
    )
    parser.add_argument(
        "prompt",
        nargs="?",
        help="what the work is, as you would ask Claude, which overnight adds to its queue; with no"
        " prompt, overnight resumes a stopped queue",
    )
    # Each option of a work defaults to None, so that one given with no prompt is refused, and the
    # help gives its default.
    parser.add_argument(
        "--dir",
        help="the folder the work runs in (default: the folder overnight is started in)",
    )
    parser.add_argument(
        "--allowed-tools",
        metavar="TOOLS",
        help="the tools that Claude may use for the work, as `claude --allowed-tools` takes them,"
        ' such as "Read,Edit,Bash(pytest:*)" (required with a prompt)',
    )
    parser.add_argument(
        "--retries",
        type=_retries,
        metavar="COUNT",
        help=f"how many times a stopped work is retried (default: {RETRIES})",
    )
    parser.add_argument(
        "--at",
        type=_at,
        metavar="HH:MM",
        help="the time the work starts at, in the computer's local time, the next time the clock"
        " reads it, so that a time already past today means that time tomorrow (default: as soon as"
        " its turn comes)",
    )
    # The queue's count, apart from the options of a work, as the queue keeps it for the works
    # after it, and `--jobs` with no prompt changes it alone.
    parser.add_argument(
        "--jobs",
        type=_jobs,
        metavar="COUNT",
        help="how many works the queue runs at once, which it keeps for the works after it, given"
        " with a work or with no prompt, while works in the same folder run one after another"
        f" (default: {queue.JOBS}, or the count given before)",
    )
    parser.add_argument("--version", action="version", version=f"overnight {version}")
    return parser


def _retries(text: str) -> int:
    if not text.isdigit():
        raise argparse.ArgumentTypeError(f'must be a whole number from 0, not "{text}"')
    return int(text)


def _jobs(text: str) -> int:
    if not text.isdigit() or int(text) < 1:
        raise argparse.ArgumentTypeError(f'must be a whole number from 1, not "{text}"')
    return int(text)


def _at(text: str) -> time:
    matched = _AT.fullmatch(text)
    if matched is None:
        raise argparse.ArgumentTypeError(
            f'must be a time of day as HH:MM, from 00:00 to 23:59, not "{text}"'
        )
    return time(int(matched[1]), int(matched[2]))


def _version(root: str) -> str:
    with open(os.path.join(root, ".claude-plugin", "plugin.json"), encoding="utf-8") as f:
        return json.load(f)["version"]
