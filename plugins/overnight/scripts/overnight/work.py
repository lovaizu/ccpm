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
# default count of retries, RETRIES, has them outlast the limit after any stop.
_FIRST_WAITS = (timedelta(minutes=5), timedelta(minutes=10))
_LATER_WAIT = timedelta(minutes=60)


@dataclass(frozen=True)
class Work:
    """A work: the `dir` it runs in, the `allowed_tools` that Claude may use, as
    `claude --allowed-tools` takes them, its `prompt`, and how many `retries` it may have."""

    dir: str
    allowed_tools: str
    prompt: str
    retries: int


@dataclass(frozen=True)
class Clock:
    """What gives the time, `now`; what waits, `sleep`, which takes seconds; and what waits until
    an event is set or the seconds pass, whichever comes first, `wait`, which takes the event and
    the seconds."""

    now: Callable[[], datetime] = datetime.now
    sleep: Callable[[float], None] = time.sleep
    wait: Callable[[threading.Event, float], object] = threading.Event.wait


def carry(record_dir: str, work: Work, clock: Clock) -> record.State:
    """Runs `work` through Claude Code until a run is done or its retries run out, going on from the
    state in `record_dir`, the work's record folder that record.start made: a waiting work from its
    first run, in a new conversation that overnight names with a new UUID, and a running one, as
    when its queue stopped, from the run after those it had, in its conversation, as a retry, even
    where its queue stopped in its first run. A retry goes on in the conversation where Claude Code
    kept it, and starts it under the same name with the work's prompt where Claude Code never did,
    as when the first run couldn't start. Writes the work's state as running, with its
    conversation and the run counted, as each run starts, so that a run that its queue's stop cut
    short counts, and a line in its log as each run starts and ends. A run that Claude Code can't
    start, such as when the work's `dir` is gone, is a stop like any other, retried until the
    retries run out. A carrying that fails in a way that no run's stop covers, such as a reply of
    claude in a form overnight doesn't know, or a record that can't be written, ends the work as
    failed, with why in its log, as far as its record can still be written. Gives the work's last
    state: done or failed. Raises OSError only where the record can't take that failure."""
    session_id = None
    runs = 0
    try:
        recorded = record.read(record_dir)
        # overnight names the conversation itself before the first run, and keeps it in the state,
        # as Claude Code names it only in a run's reply, which a run stopped short may never give.
        new = recorded.session_id is None
        session_id = recorded.session_id or str(uuid.uuid4())
        runs = recorded.runs
        while True:
            runs += 1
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
            clock.sleep(wait.total_seconds())
    except Exception as error:  # noqa: BLE001 - what no run's stop covers ends this work alone.
        why = " ".join(f"{type(error).__name__}: {error}".split())
        # Why goes to the log before the state, so that a record whose state can't be written
        # still says it.
        record.log(record_dir, f"{_hhmm(clock.now())} overnight couldn't go on: {why}")
        return _end(record_dir, record.State("failed", work.dir, session_id, runs))


def _wait_before(retry: int) -> timedelta:
    """The wait before retry `retry`, counted from 1."""
    if retry <= len(_FIRST_WAITS):
        return _FIRST_WAITS[retry - 1]
    return _LATER_WAIT


def _end(record_dir: str, state: record.State, *last: str) -> record.State:
    """Writes the work's last `state`, and logs `last`, the line of its last run where it has one,
    then the work's end."""
    record.write(record_dir, state)
    for line in last:
        record.log(record_dir, line)
    runs = f"{state.runs} run{'' if state.runs == 1 else 's'}"
    record.log(record_dir, f"work {record.work_id(record_dir)} {state.status} after {runs}")
    return state


def _hhmm(moment: datetime) -> str:
    return moment.strftime("%H:%M")
