"""The state of each point on this computer: waiting, open, or closed, each a folder, and that
at most one is open."""

from __future__ import annotations

import json
import os
from typing import Any, TypedDict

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
    """The open point that an answer to `answered_to` closes, or a refusal saying why none."""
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


def _write(data: str, state: str, point: Point) -> None:
    path = _path(data, state, point["id"], make=True)
    writing = f"{path}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        f.write(json.dumps(point) + "\n")
    os.replace(writing, path)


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


def _read(data: str, state: str, name: str) -> Point:
    with open(_path(data, state, name), encoding="utf-8") as f:
        point: Point = json.load(f)
    return point
