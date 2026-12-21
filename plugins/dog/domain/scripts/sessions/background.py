"""How a piece's session runs where the user has no herdr: as a background session of Claude
Code's, in a worktree that the sessions script makes and a stop keeps, so that the user opens it in
Claude Code's agent view, and dog needs nothing beyond Claude Code."""

from __future__ import annotations

import json
import re

from records.fault import CantRun, Refused

from sessions import checkout
from sessions.program import Ran, run
from sessions.register import Launch, Session

WAY = "claude"
_STARTED = re.compile(r"backgrounded · (\w+)")


def start(launch: Launch) -> Session:
    piece = launch.piece
    checkout.add(piece.checkout, piece.branch, launch.worktree)
    try:
        return resume(launch)
    except CantRun:
        checkout.remove(piece.checkout, launch.worktree)
        raise


def resume(launch: Launch) -> Session:
    piece = launch.piece
    # `--` before the word, so that claude takes a word that begins with a dash as the word.
    ran = _claude(launch.worktree, "--bg", "--name", piece.named, *launch.claude, "--", launch.word)
    started = _STARTED.match(ran.out)
    if ran.code or not started:
        raise CantRun(
            f"Claude Code didn't start the session of {piece.named}: {ran.said.rstrip('.')}."
            f" {launch.at_a_question()}"
        )
    short = started.group(1)
    listed = _entry(launch.worktree, short)
    return Session(piece, launch.worktree, WAY, {"id": short, "session": str(listed["sessionId"])})


def say(session: Session, word: str) -> bool:
    """The session stopped and woken with the word, as Claude Code gives a word from outside to a
    running background session only as a copy of it, and wakes a stopped one with the options it
    started with. False where the user deleted the session in agent view, which takes no word."""
    listed = _entry(session.worktree, session.ids["id"])
    if not listed:
        return False
    # Claude Code's list says busy only while a turn runs, and working also once a clear has ended.
    if listed.get("status") == "busy":
        raise Refused(
            f"the session of {session.piece.named} is in a turn, which a stop would cut short:"
            " stop it again once the turn ends."
        )
    _must(session, "stop", session.ids["id"])
    woken = _must(session, "--resume", session.ids["session"], "--bg", "--", word)
    started = _STARTED.match(woken.out)
    if started and started.group(1) != session.ids["id"]:
        copy = started.group(1)
        _must(session, "stop", copy)
        _must(session, "rm", copy)
        raise CantRun(
            f"the session of {session.piece.named} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: stop the session again. Claude Code"
            f" said: {woken.said}"
        )
    return True


def end(session: Session) -> None:
    # The user may have deleted the session in agent view, which leaves the worktree of the
    # sessions script's own behind, and a worktree that session ready made has had no session yet.
    short = session.ids.get("id")
    if short and _entry(session.worktree, short):
        _must(session, "stop", short)
        _must(session, "rm", short)


def stop(session: Session) -> None:
    end(session)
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
