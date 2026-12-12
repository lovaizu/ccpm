"""How a piece's session runs where the user has no herdr: as a background session of Claude
Code's, in a worktree that the sessions script makes, so that the user opens it in Claude Code's
agent view, and pair needs nothing beyond Claude Code."""

from __future__ import annotations

import json
import re

from records.fault import CantRun, Refused

from sessions import checkout
from sessions.program import Ran, run
from sessions.register import Keep, Launch, Session

WAY = "claude"
_STARTED = re.compile(r"backgrounded · (\w+)")


def start(launch: Launch, keep: Keep) -> Session:
    piece = launch.piece
    checkout.add(piece.checkout, piece.branch, launch.worktree)
    keep(Session(piece, launch.worktree, WAY, {}))
    named = f"{piece.repository} {piece.branch}"
    # `--` before the word, so that claude takes a word that begins with a dash as the word.
    ran = _claude(launch.worktree, "--bg", "--name", named, *launch.claude, "--", launch.word)
    started = _STARTED.match(ran.out)
    if ran.code or not started:
        checkout.remove(piece.checkout, launch.worktree)
        raise CantRun(
            f"Claude Code didn't start the session of {named}: {ran.said.rstrip('.')}."
            f" {launch.at_a_question()}"
        )
    short = started.group(1)
    entry = _entry(launch.worktree, short)
    return Session(piece, launch.worktree, WAY, {"id": short, "session": str(entry["sessionId"])})


def say(session: Session, word: str) -> None:
    """The session stopped and woken with the word, as Claude Code gives a word from outside to a
    running background session only as a copy of it, and wakes a stopped one with the options it
    started with."""
    # Claude Code's list says busy only while a turn runs, and working also once a clear has ended.
    if _entry(session.worktree, session.ids["id"]).get("status") == "busy":
        raise Refused(
            f"the session of {_named(session)} is in a turn, which a stop would cut short: give"
            " the word once the turn ends, as its notice tells."
        )
    _must(session, "stop", session.ids["id"])
    woken = _must(session, "--resume", session.ids["session"], "--bg", "--", word)
    started = _STARTED.match(woken.out)
    if started and started.group(1) != session.ids["id"]:
        copy = started.group(1)
        _must(session, "stop", copy)
        _must(session, "rm", copy)
        raise CantRun(
            f"the session of {_named(session)} was still ending its turn, so Claude Code started a"
            f" copy of it, which sessions removed: give the word again. Claude Code said:"
            f" {woken.said}"
        )


def stop(session: Session) -> None:
    # The user may have deleted the session in agent view, which leaves the worktree of the
    # sessions script's own behind.
    if _entry(session.worktree, session.ids["id"]):
        _must(session, "stop", session.ids["id"])
        _must(session, "rm", session.ids["id"])
    checkout.remove(session.piece.checkout, session.worktree)


def _entry(worktree: str, short: str) -> dict[str, object]:
    listed = _claude(worktree, "agents", "--json", "--all")
    return next((entry for entry in json.loads(listed.out) if entry.get("id") == short), {})


def _must(session: Session, *args: str) -> Ran:
    ran = _claude(session.worktree, *args)
    if ran.code:
        raise CantRun(f"claude {args[0]} failed for the session of {_named(session)}: {ran.said}")
    return ran


def _claude(worktree: str, *args: str) -> Ran:
    return run(["claude", *args], cwd=worktree)


def _named(session: Session) -> str:
    return f"{session.piece.repository} {session.piece.branch}"
