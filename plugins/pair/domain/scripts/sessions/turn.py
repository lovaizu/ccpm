"""What a turn's start and end, and a clear of the context, in a piece's session tell GitHub and
pair, so that one computer alone goes on with the piece, every computer sees what it waits on, and
pair hears of each turn that needs it, with the context that the session uses at its end."""

from __future__ import annotations

import io
import json
from collections.abc import Mapping
from typing import Any

from records import command as records
from records.command import Answer, Outside

from sessions import checkout, context, glance, notice, said
from sessions.register import Session

Hook = Mapping[str, Any]


def started(data: str, session: Session, _hook: Hook, outside: Outside, now_ns: int) -> Answer:
    told = _told(session, "start")
    code, _, refused = _records(outside, "run", session)
    if code == 0:
        _stage(data, session, "working", now_ns)
        notice.keep_of_session(data, told, now_ns)
        return 0, "", ""
    _stage(data, session, "stopped", now_ns)
    notice.keep_of_session(data, {**told, "trouble": refused.strip()}, now_ns)
    blocked = {"decision": "block", "reason": refused.strip()}
    return 0, json.dumps(blocked) + "\n", ""


def ended(data: str, session: Session, hook: Hook, outside: Outside, now_ns: int) -> Answer:
    # A turn that ends with work in flight, such as a background subagent's, ends to be woken by
    # that work, not by its user.
    waits = not (hook.get("background_tasks") or hook.get("session_crons"))
    used = context.used_tokens(hook["transcript_path"])
    message = hook.get("last_assistant_message")
    told = {
        **_told(session, "end"),
        "waits": waits,
        "message": message,
        "said": said.turn_texts(hook["transcript_path"], message),
        "context_tokens": used,
        "large": context.is_large(used),
    }
    if waits:
        pushed = checkout.unpushed(session.worktree) is None
        code, _, refused = _records(outside, "wait", session, "pushed" if pushed else "unpushed")
        if code:
            told["trouble"] = refused.strip()
        _stage(data, session, "stopped" if code else "settling", now_ns)
    notice.keep_of_session(data, told, now_ns)
    return 0, "", ""


def cleared(data: str, session: Session, _hook: Hook, _outside: Outside, now_ns: int) -> Answer:
    notice.keep_of_session(data, _told(session, "clear"), now_ns)
    return 0, "", ""


def _stage(data: str, session: Session, stage: glance.Stage, now_ns: int) -> None:
    piece = session.piece
    # The turns that a restart gives its session are the restart's, which names its own stages.
    if not notice.restarting(data, piece.repository, piece.branch):
        glance.stage_to(data, piece.repository, piece.branch, stage, now_ns)


def _told(session: Session, turn: str) -> dict[str, Any]:
    return {"repository": session.piece.repository, "branch": session.piece.branch, "turn": turn}


def _records(outside: Outside, verb: str, session: Session, *more: str) -> Answer:
    piece = session.piece
    argv = ["piece", verb, piece.repository, piece.branch, *more]
    return records.main(argv, io.StringIO(""), outside)
