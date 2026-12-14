"""What a turn's start and end, and a clear of the context, in a piece's session tell GitHub and
pair, so that one computer alone goes on with the piece, every computer sees what it waits on, and
pair hears of each turn that needs it, with the context that the session uses at its end."""

from __future__ import annotations

import io
import json
from collections.abc import Mapping
from typing import Any

from records import command as records

from sessions import checkout, context, notice
from sessions.register import Session

Answer = tuple[int, str, str]
Hook = Mapping[str, Any]


def started(data: str, session: Session, _hook: Hook, outside: records.Outside) -> Answer:
    told = _told(session, "start")
    code, _, said = _records(outside, "run", session)
    if code == 0:
        notice.keep_of_session(data, told)
        return 0, "", ""
    notice.keep_of_session(data, {**told, "trouble": said.strip()})
    blocked = {"decision": "block", "reason": said.strip()}
    return 0, json.dumps(blocked) + "\n", ""


def ended(data: str, session: Session, hook: Hook, outside: records.Outside) -> Answer:
    # A turn that ends with work in flight, such as a background subagent's, ends to be woken by
    # that work, not by its user.
    waits = not (hook.get("background_tasks") or hook.get("session_crons"))
    used = context.used_tokens(hook["transcript_path"])
    told = {
        **_told(session, "end"),
        "waits": waits,
        "message": hook.get("last_assistant_message"),
        "context_tokens": used,
        "large": context.is_large(used),
    }
    if waits:
        pushed = checkout.unpushed(session.worktree) is None
        code, _, said = _records(outside, "wait", session, "pushed" if pushed else "unpushed")
        if code:
            told["trouble"] = said.strip()
    notice.keep_of_session(data, told)
    return 0, "", ""


def cleared(data: str, session: Session, _hook: Hook, _outside: records.Outside) -> Answer:
    notice.keep_of_session(data, _told(session, "clear"))
    return 0, "", ""


def _told(session: Session, turn: str) -> dict[str, Any]:
    return {"repository": session.piece.repository, "branch": session.piece.branch, "turn": turn}


def _records(outside: records.Outside, verb: str, session: Session, *more: str) -> Answer:
    piece = session.piece
    argv = ["piece", verb, piece.repository, piece.branch, *more]
    return records.main(argv, io.StringIO(""), outside)
