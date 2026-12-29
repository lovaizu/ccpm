from __future__ import annotations

import threading
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta

from overnight import claude, record

GO_ON = "Go on with the work from where it stopped."
_SOON_WAITS_FOR_SHORT_ERRORS = (timedelta(minutes=5), timedelta(minutes=10))
_HOURLY_WAIT_FOR_THE_LIMIT_TO_LIFT = timedelta(minutes=60)


@dataclass(frozen=True)
class Work:
    dir: str
    allowed_tools: str
    prompt: str
    retries: int


@dataclass(frozen=True)
class Clock:
    now: Callable[[], datetime] = datetime.now
    sleep_seconds: Callable[[float], None] = time.sleep
    wait_seconds: Callable[[threading.Event, float], object] = threading.Event.wait


def carry(record_dir: str, work: Work, clock: Clock) -> record.State:
    recorded = record.read(record_dir)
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
        clock.sleep_seconds(wait.total_seconds())


def _wait_before(retry: int) -> timedelta:
    if retry <= len(_SOON_WAITS_FOR_SHORT_ERRORS):
        return _SOON_WAITS_FOR_SHORT_ERRORS[retry - 1]
    return _HOURLY_WAIT_FOR_THE_LIMIT_TO_LIFT


def _end(record_dir: str, state: record.State, last: str) -> record.State:
    record.write(record_dir, state)
    record.log(record_dir, last)
    runs = f"{state.runs} run{'' if state.runs == 1 else 's'}"
    record.log(record_dir, f"work {record.work_id(record_dir)} {state.status} after {runs}")
    return state


def _hhmm(moment: datetime) -> str:
    return moment.strftime("%H:%M")
