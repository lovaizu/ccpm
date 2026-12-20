"""How each piece goes, from what the sessions, the points,
and the records scripts keep: a piece that runs on no computer has no session here, so its line
comes from its record in the clone of the private repository."""

from __future__ import annotations

import json
import os
from typing import Literal, NamedTuple

from points import store
from records import clone, name
from records import piece as records_piece
from records.fault import CantRun

from sessions import register

Stage = Literal["working", "settling", "asks-you", "restarting", "stopped"]

_FOLDER = "stages"
_NS_PER_MINUTE = 60 * 10**9


class PieceLine(NamedTuple):
    """One piece's line, which `_asdict` gives in the form of `glance.schema.json`."""

    name: str
    stage: Stage
    minutesInStage: int | None
    """Whole minutes from 0, or None for a piece that runs on no computer and has no point, as no
    stage clock runs for it."""
    progress: str | None = None
    """Where a piece that runs on no computer stood, with each CI failure that waits with it, as
    its record says."""


def lines(data: str, now_ns: int) -> list[PieceLine]:
    asked = _asked_since(data)
    glance: list[PieceLine] = []
    for session in register.listing(data):
        piece = session.piece
        stage, since = _read(data, piece.repository, piece.branch, now_ns)
        if (piece.repository, piece.branch) in asked:
            stage, since = "asks-you", asked[(piece.repository, piece.branch)]
        glance.append(PieceLine(piece.branch, stage, _minutes(now_ns, since)))
    for held in _on_no_computer(data):
        key = (held.repository, held.branch)
        stage = "asks-you" if key in asked else "stopped"
        minutes = _minutes(now_ns, asked[key]) if key in asked else None
        glance.append(PieceLine(held.branch, stage, minutes, held.record.progress))
    return glance


def _minutes(now_ns: int, since: int) -> int:
    return max(0, (now_ns - since) // _NS_PER_MINUTE)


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


def runs_on_no_computer(data: str, repository: str, branch: str) -> bool:
    return any(
        each.repository == repository and each.branch == branch for each in _on_no_computer(data)
    )


def _on_no_computer(data: str) -> list[records_piece.UnderWay]:
    """Read from the clone as it lies, with no sync, as a look every few seconds costs no send; a
    record caught half written shows at the next look."""
    repository = name.of(data)
    if not repository:
        return []
    try:
        held = records_piece.under_way(clone.folder_of(data, repository))
    except CantRun:
        return []
    return [each for each in held if each.record.computer is None]
