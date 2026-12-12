"""What a turn's start and end in a piece's session tell GitHub and pair, so that one computer
alone goes on with the piece, every computer sees what it waits on, and pair hears of each turn."""

from __future__ import annotations

import io
import json
from collections.abc import Mapping
from typing import Any

from records import command as records

from sessions import checkout, notice
from sessions.register import Session

Answer = tuple[int, str, str]


def started(data: str, session: Session, outside: records.Outside) -> Answer:
    told = _told(session, "start")
    code, _, said = _records(outside, "run", session)
    if code == 0:
        notice.keep(data, told)
        return 0, "", ""
    notice.keep(data, {**told, "trouble": said.strip()})
    blocked = {"decision": "block", "reason": said.strip()}
    return 0, json.dumps(blocked) + "\n", ""


def ended(data: str, session: Session, hook: Mapping[str, Any], outside: records.Outside) -> Answer:
    # A turn that ends with work in flight, such as a background subagent's, ends to be woken by
    # that work, not by its user.
    waits = not (hook.get("background_tasks") or hook.get("session_crons"))
    told = {**_told(session, "end"), "waits": waits, "message": hook.get("last_assistant_message")}
    if waits:
        pushed = checkout.unpushed(session.worktree) is None
        code, _, said = _records(outside, "wait", session, "pushed" if pushed else "unpushed")
        if code:
            told["trouble"] = said.strip()
    notice.keep(data, told)
    return 0, "", ""


def _told(session: Session, turn: str) -> dict[str, Any]:
    return {"repository": session.piece.repository, "branch": session.piece.branch, "turn": turn}


def _records(outside: records.Outside, verb: str, session: Session, *more: str) -> Answer:
    piece = session.piece
    argv = ["piece", verb, piece.repository, piece.branch, *more]
    return records.main(argv, io.StringIO(""), outside)
