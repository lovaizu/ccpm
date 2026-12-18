"""How each piece goes, in the stage words that the band shows, from what the sessions and the
points scripts keep."""

from __future__ import annotations

import json
import os
from typing import Literal, NamedTuple

from points import store

from sessions import register

Stage = Literal["working", "settling", "asks-you", "restarting", "stopped"]

_FOLDER = "stages"
_NS_PER_MINUTE = 60 * 10**9


class PieceLine(NamedTuple):
    """One piece's line, which `_asdict` gives in the form of `glance.schema.json`."""

    name: str
    stage: Stage
    minutesInStage: int
    """Whole minutes from 0."""


def lines(data: str, now_ns: int) -> list[PieceLine]:
    asked = _asked_since(data)
    glance: list[PieceLine] = []
    for session in register.listing(data):
        piece = session.piece
        stage, since = _read(data, piece.repository, piece.branch, now_ns)
        if (piece.repository, piece.branch) in asked:
            stage, since = "asks-you", asked[(piece.repository, piece.branch)]
        glance.append(PieceLine(piece.branch, stage, max(0, (now_ns - since) // _NS_PER_MINUTE)))
    return glance


def stage_to(data: str, repository: str, branch: str, stage: Stage, now_ns: int) -> None:
    held, _ = _read(data, repository, branch, now_ns)
    path = register.path_of(data, repository, branch, _FOLDER)
    if os.path.isfile(path) and held == stage:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps({"stage": stage, "since": now_ns}) + "\n")


def _read(data: str, repository: str, branch: str, now_ns: int) -> tuple[Stage, int]:
    path = register.path_of(data, repository, branch, _FOLDER)
    if not os.path.isfile(path):
        return "working", now_ns
    with open(path, encoding="utf-8") as f:
        held = json.load(f)
    stage: Stage = held["stage"]
    return stage, int(held["since"])


def _asked_since(data: str) -> dict[tuple[str, str], int]:
    """Where each piece that a point waits on or is open for asks the user since, the oldest point
    of the piece deciding."""
    asked: dict[tuple[str, str], int] = {}
    for point in store.listing(data):
        piece = point["piece"]
        if piece is not None:
            asked.setdefault((piece["repository"], piece["branch"]), int(point["id"].split("-")[0]))
    return asked
