"""How a piece's session runs where the user has no herdr: as a background session of Claude
Code's, in a worktree that the sessions script makes, so that the user opens it in Claude Code's
agent view, and dog needs nothing beyond Claude Code."""

from __future__ import annotations

import json
import re

from records.fault import CantRun

from sessions import checkout
from sessions.program import Ran, run
from sessions.register import Launch, Session

WAY = "claude"
_STARTED = re.compile(r"backgrounded · (\w+)")


def start(launch: Launch) -> Session:
    piece = launch.piece
    checkout.add(piece.checkout, piece.branch, launch.worktree)
    # `--` before the word, so that claude takes a word that begins with a dash as the word.
    ran = _claude(launch.worktree, "--bg", "--name", piece.named, *launch.claude, "--", launch.word)
    started = _STARTED.match(ran.out)
    if ran.code or not started:
        checkout.remove(piece.checkout, launch.worktree)
        raise CantRun(
            f"Claude Code didn't start the session of {piece.named}: {ran.said.rstrip('.')}."
            f" {launch.at_a_question()}"
        )
    short = started.group(1)
    listed = _entry(launch.worktree, short)
    return Session(piece, launch.worktree, WAY, {"id": short, "session": str(listed["sessionId"])})


def stop(session: Session) -> None:
    # The user may have deleted the session in agent view, which leaves the worktree of the
    # sessions script's own behind.
    if _entry(session.worktree, session.ids["id"]):
        _must(session, "stop", session.ids["id"])
        _must(session, "rm", session.ids["id"])
    checkout.remove(session.piece.checkout, session.worktree)


def _entry(worktree: str, short: str) -> dict[str, object]:
    """Claude Code's entry of the background session by its short id, or none where it's gone."""
    listed = _claude(worktree, "agents", "--json", "--all")
    return next((each for each in json.loads(listed.out) if each.get("id") == short), {})


def _must(session: Session, *args: str) -> Ran:
    ran = _claude(session.worktree, *args)
    if ran.code:
        raise CantRun(
            f"claude {args[0]} failed for the session of {session.piece.named}: {ran.said}"
        )
    return ran


def _claude(worktree: str, *args: str) -> Ran:
    return run(["claude", *args], cwd=worktree)
