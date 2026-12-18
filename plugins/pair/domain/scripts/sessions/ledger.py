"""The state of each notice on this computer: kept, handed to pairbell, settled with a reason, or
raised as a point, each state a folder, so that no two writers clash and a notice is never lost
between them."""

from __future__ import annotations

import json
import os
from typing import Any

from records.fault import Refused

Told = dict[str, Any]
"""What a keeper hands to `keep`: a notice of a turn of a piece's session, of the CI watch's finding
of an open pull request, or of the end of the CI agent's or the evaluator's session, in the form of
`notice.schema.json` less what the ledger adds."""

Notice = dict[str, Any]
"""A notice as the ledger holds it and as the sessions script prints it, one JSON line each, in the
form of `notice.schema.json`: the told fields, the `id` that sorts in the order the notices came,
and, once it leaves the open states, `reason` and `settledAt` (epoch nanoseconds) or `point`, the
id of the point that it became."""

FOLDER = "notices"
_KEPT, _HANDED, _SETTLED, _RAISED = "kept", "handed", "settled", "raised"
_OPEN = (_KEPT, _HANDED)
# Where a notice is written before it moves into its state whole, so that no reader sees one half
# written.
_WRITING = "notices.writing"


def keep(data: str, told: Told, now_ns: int) -> str:
    _migrate(data)
    at = now_ns
    while True:
        notice_id = f"{at:020d}-{os.getpid()}"
        if not _exists(data, notice_id):
            break
        at += 1
    _write(data, _KEPT, {"id": notice_id, **told})
    return notice_id


def hand(data: str) -> list[Notice]:
    _migrate(data)
    handed = []
    for name in _names(data, _KEPT):
        notice = _read(data, _KEPT, name)
        try:
            os.replace(_path(data, _KEPT, name), _path(data, _HANDED, name, make=True))
        except FileNotFoundError:
            continue
        handed.append(notice)
    return handed


def reopen(data: str) -> int:
    count = 0
    for name in _names(data, _HANDED):
        try:
            os.replace(_path(data, _HANDED, name), _path(data, _KEPT, name, make=True))
        except FileNotFoundError:
            continue
        count += 1
    return count


def open_ones(data: str) -> list[Notice]:
    _migrate(data)
    both = [_read(data, state, name) for state in _OPEN for name in _names(data, state)]
    return sorted(both, key=lambda notice: notice["id"])


def open_notice(data: str, notice_id: str) -> Notice:
    """The open notice, or a refusal saying why the notice isn't open."""
    return _read(data, _open_state(data, notice_id), notice_id)


def settle(data: str, notice_id: str, reason: str, now_ns: int) -> None:
    state = _open_state(data, notice_id)
    if not reason.strip():
        raise Refused(f"give the reason that notice {notice_id} is settled by: it is empty.")
    notice = _read(data, state, notice_id)
    _move(data, state, _SETTLED, {**notice, "reason": reason.strip(), "settledAt": now_ns})


def raise_(data: str, notice_id: str, point_id: str) -> None:
    state = _open_state(data, notice_id)
    notice = _read(data, state, notice_id)
    _move(data, state, _RAISED, {**notice, "point": point_id})


def settled(data: str, since_ns: int | None) -> list[Notice]:
    every = [_read(data, _SETTLED, name) for name in _names(data, _SETTLED)]
    late = [each for each in every if each["settledAt"] >= (since_ns or 0)]
    return sorted(late, key=lambda notice: (notice["settledAt"], notice["id"]))


def _open_state(data: str, notice_id: str) -> str:
    """Where the open notice lies, or a refusal saying why the notice isn't open."""
    _migrate(data)
    state = next((s for s in (*_OPEN, _SETTLED, _RAISED) if _exists_in(data, s, notice_id)), None)
    if state is None:
        raise Refused(f"no notice {notice_id} lies on this computer: take an id from notice list.")
    if state not in _OPEN:
        raise Refused(f"notice {notice_id} is {state} already: only an open notice changes.")
    return state


def _exists(data: str, notice_id: str) -> bool:
    return any(_exists_in(data, state, notice_id) for state in (*_OPEN, _SETTLED, _RAISED))


def _exists_in(data: str, state: str, notice_id: str) -> bool:
    return os.path.isfile(_path(data, state, notice_id))


def _move(data: str, source: str, target: str, notice: Notice) -> None:
    _write(data, target, notice)
    os.remove(_path(data, source, notice["id"]))


def _write(data: str, state: str, notice: Notice) -> None:
    name = notice["id"]
    writing = os.path.join(data, _WRITING, f"{state}-{name}.json")
    os.makedirs(os.path.dirname(writing), exist_ok=True)
    with open(writing, "w", encoding="utf-8") as f:
        f.write(json.dumps(notice) + "\n")
    os.replace(writing, _path(data, state, name, make=True))


def _path(data: str, state: str, name: str, make: bool = False) -> str:
    folder = os.path.join(data, FOLDER, state)
    if make:
        os.makedirs(folder, exist_ok=True)
    return os.path.join(folder, f"{name}.json")


def _names(data: str, state: str) -> list[str]:
    folder = os.path.join(data, FOLDER, state)
    if not os.path.isdir(folder):
        return []
    return sorted(name[: -len(".json")] for name in os.listdir(folder) if name.endswith(".json"))


def _read(data: str, state: str, name: str) -> Notice:
    with open(_path(data, state, name), encoding="utf-8") as f:
        notice: Notice = json.load(f)
    return notice


def _migrate(data: str) -> None:
    """A flat file that an earlier pair left in notices/ is a kept notice, its name its id."""
    folder = os.path.join(data, FOLDER)
    if not os.path.isdir(folder):
        return
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        if not (name.endswith(".json") and os.path.isfile(path)):
            continue
        with open(path, encoding="utf-8") as f:
            old = json.load(f)
        _write(data, _KEPT, {"id": name[: -len(".json")], **old})
        os.remove(path)
