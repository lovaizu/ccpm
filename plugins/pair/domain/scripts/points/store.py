"""The state of each point on this computer: waiting, open, or closed, each a folder, and that
at most one is open."""

from __future__ import annotations

import os
from typing import Any, TypedDict

from folder_store import FolderStore
from records.fault import Refused


class PieceRef(TypedDict):
    repository: str
    branch: str


class NewPoint(TypedDict):
    piece: PieceRef | None
    """None for a point of pair's own trouble, which no piece holds."""
    text: str
    said: list[str]


Point = dict[str, Any]
"""A point as the store holds it and as the points script prints it, in the form of
`point.schema.json`: the new point's fields, the `id` that sorts in the order the points were
added, and, once closed, `closedAt` in epoch nanoseconds."""

FOLDER = "points"
_WAITING, _OPEN, _CLOSED = "waiting", "open", "closed"
_store = FolderStore(FOLDER)
_path, _names, _read, _write = _store.path, _store.names, _store.read, _store.write


def add(data: str, point: NewPoint, now_ns: int) -> str:
    at = now_ns
    while os.path.exists(_path(data, _WAITING, f"{at:020d}-{os.getpid()}")):
        at += 1
    point_id = f"{at:020d}-{os.getpid()}"
    _write(data, _WAITING, {"id": point_id, **point})
    return point_id


def next_(data: str, again: bool) -> Point | None:
    held = opened(data)
    if held is not None:
        return held if again else None
    waiting = _names(data, _WAITING)
    if not waiting:
        return None
    os.replace(_path(data, _WAITING, waiting[0]), _path(data, _OPEN, waiting[0], make=True))
    return opened(data)


def held(data: str, point_id: str, answered_to: PieceRef | None) -> Point:
    point = opened(data)
    if point is None or point["id"] != point_id:
        raise Refused(f"point {point_id} isn't open: only the open point closes.")
    if point["piece"] != answered_to:
        raise Refused(_whose(point_id, point["piece"]))
    return point


def close(data: str, point_id: str, answered_to: PieceRef | None, now_ns: int) -> None:
    held_open = held(data, point_id, answered_to)
    closed: Point = {**held_open, "closedAt": now_ns}
    _write(data, _CLOSED, closed)
    os.remove(_path(data, _OPEN, point_id))


def put_away(data: str, point_id: str, now_ns: int) -> None:
    """Closes a point that no answer is to close, as its piece has nothing to answer it."""
    for state in (_OPEN, _WAITING):
        if os.path.isfile(_path(data, state, point_id)):
            point = _read(data, state, point_id)
            _write(data, _CLOSED, {**point, "closedAt": now_ns})
            os.remove(_path(data, state, point_id))


def listing(data: str) -> list[Point]:
    held = opened(data)
    waiting = [_read(data, _WAITING, name) for name in _names(data, _WAITING)]
    return [held, *waiting] if held is not None else waiting


def opened(data: str) -> Point | None:
    names = _names(data, _OPEN)
    return _read(data, _OPEN, names[0]) if names else None


def _whose(point_id: str, piece: PieceRef | None) -> str:
    if piece is None:
        return f"point {point_id} holds no piece: it closes by points close {point_id}."
    return (
        f"point {point_id} holds the piece {piece['repository']} {piece['branch']}: it closes when"
        f" its answer reaches that piece, by sessions session say ... --answers {point_id}."
    )
