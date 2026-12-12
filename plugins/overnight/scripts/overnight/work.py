"""When one work's runs are asked of Claude Code: the retries in the same conversation, the waits
before each, and what each run adds to the work's state and log."""

from __future__ import annotations

import threading
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta

from overnight import claude, record

# What a retry asks Claude, in the conversation that the stop left, as a user at the keyboard would
# type once the limit lifts.
GO_ON = "Go on with the work from where it stopped."
# The waits before the first retries, then before each after them: 5 and 10 minutes catch a short
# error soon, and 60 minutes each go on within an hour of the limit's lifting, while the command's
# default count of retries, RETRIES, says how long they go on in all.
_FIRST_WAITS = (timedelta(minutes=5), timedelta(minutes=10))
_LATER_WAIT = timedelta(minutes=60)


@dataclass(frozen=True)
class Work:
    dir: str
    allowed_tools: str
    prompt: str
    retries: int


@dataclass(frozen=True)
class Clock:
    """The time and the waits of a work and of the runner, which a case replaces with its own."""

    now: Callable[[], datetime] = datetime.now
    sleep_seconds: Callable[[float], None] = time.sleep
    wait_seconds: Callable[[threading.Event, float], object] = threading.Event.wait


def carry(record_dir: str, work: Work, clock: Clock) -> record.State:
    """Goes on from the work's recorded state, so that a work that its queue's stop cut short goes
    on as a retry in its conversation."""
    recorded = record.read(record_dir)
    # overnight names the conversation itself before the first run, and keeps it in the state, as
    # Claude Code names it only in a run's reply, which a run stopped short may never give.
    new = recorded.session_id is None
    session_id = recorded.session_id or str(uuid.uuid4())
    runs = recorded.runs
    while True:
        runs += 1
        # The state is written as the run starts, so that a run cut short counts.
        record.write(record_dir, record.State("running", work.dir, session_id, runs))
        record.log(record_dir, f"{_hhmm(clock.now())} run {runs} started")
        if new:
            reply = claude.ask(work.dir, work.allowed_tools, work.prompt, session_id, new=True)
        else:
            reply = claude.go_on(work.dir, work.allowed_tools, work.prompt, GO_ON, session_id)
        new = False
        if reply.done:
            state = record.State("done", work.dir, session_id, runs)
            return _end(record_dir, state, f"{_hhmm(clock.now())} run {runs} done")
        stop = f"{_hhmm(clock.now())} run {runs} stopped: {reply.reason}."
        if runs > work.retries:
            state = record.State("failed", work.dir, session_id, runs)
            return _end(record_dir, state, f"{stop} No retries left.")
        wait = _wait_before(runs)
        at = _hhmm(clock.now() + wait)
        record.log(record_dir, f"{stop} Retry {runs} of {work.retries} at {at}.")
        clock.sleep_seconds(wait.total_seconds())


def _wait_before(retry: int) -> timedelta:
    if retry <= len(_FIRST_WAITS):
        return _FIRST_WAITS[retry - 1]
    return _LATER_WAIT


def _end(record_dir: str, state: record.State, last: str) -> record.State:
    record.write(record_dir, state)
    record.log(record_dir, last)
    runs = f"{state.runs} run{'' if state.runs == 1 else 's'}"
    record.log(record_dir, f"work {record.work_id(record_dir)} {state.status} after {runs}")
    return state


def _hhmm(moment: datetime) -> str:
    return moment.strftime("%H:%M")
