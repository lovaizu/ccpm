"""How a piece's session runs where the user has no herdr: as a background session of Claude
Code's, in a worktree that the sessions script makes, so that the user opens it in Claude Code's
agent view, and pair needs nothing beyond Claude Code."""

from __future__ import annotations

import json
import re
from typing import NamedTuple

from records.fault import CantRun, Refused

from sessions import checkout
from sessions.program import Ran, run
from sessions.register import Keep, Launch, Session

WAY = "claude"
STARTED = re.compile(r"backgrounded · (\w+)")


class Begun(NamedTuple):
    short: str
    """Claude Code's short id of the background session."""
    session: str


def start(launch: Launch, keep: Keep) -> Session:
    piece = launch.piece
    checkout.add(piece.checkout, piece.branch, launch.worktree)
    keep(Session(piece, launch.worktree, WAY, {}))
    try:
        begun = begin(
            launch.worktree,
            ("--name", piece.named, *launch.claude),
            launch.word,
            f"the session of {piece.named}",
        )
    except CantRun as failed:
        checkout.remove(piece.checkout, launch.worktree)
        raise CantRun(f"{failed} {launch.at_a_question()}") from failed
    return Session(piece, launch.worktree, WAY, {"id": begun.short, "session": begun.session})


def begin(folder: str, args: tuple[str, ...], word: str, what: str) -> Begun:
    # `--` before the word, so that claude takes a word that begins with a dash as the word.
    ran = _claude(folder, "--bg", *args, "--", word)
    started = STARTED.match(ran.out)
    if ran.code or not started:
        raise CantRun(f"Claude Code didn't start {what}: {ran.said.rstrip('.')}.")
    short = started.group(1)
    return Begun(short, str(entry(folder, short)["sessionId"]))


def wake(folder: str, short: str, session: str, word: str, whose: str) -> None:
    """The session stopped and woken with the word, as Claude Code gives a word from outside to a
    running background session only as a copy of it, and wakes a stopped one with the options it
    started with."""
    # Claude Code's list says busy only while a turn runs, and working also once a clear has ended.
    if entry(folder, short).get("status") == "busy":
        raise Refused(
            f"{whose} is in a turn, which a stop would cut short: give the word once the turn ends."
        )
    _must(folder, whose, "stop", short)
    woken = _must(folder, whose, "--resume", session, "--bg", "--", word)
    started = STARTED.match(woken.out)
    if started and started.group(1) != short:
        copy = started.group(1)
        _must(folder, whose, "stop", copy)
        _must(folder, whose, "rm", copy)
        raise CantRun(
            f"{whose} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: give the word again. Claude Code said:"
            f" {woken.said}"
        )


def say(session: Session, word: str) -> None:
    whose = f"the session of {session.piece.named}"
    wake(session.worktree, session.ids["id"], session.ids["session"], word, whose)


def remove(folder: str, short: str, whose: str) -> None:
    """The session stopped and taken off Claude Code's list, where the user has not deleted it
    in agent view already."""
    if entry(folder, short):
        _must(folder, whose, "stop", short)
        _must(folder, whose, "rm", short)


def stop(session: Session) -> None:
    # The user may have deleted the session in agent view, which leaves the worktree of the
    # sessions script's own behind.
    remove(session.worktree, session.ids["id"], f"the session of {session.piece.named}")
    checkout.remove(session.piece.checkout, session.worktree)


def entry(worktree: str, short: str) -> dict[str, object]:
    """Claude Code's entry of the background session by its short id, or none where it's gone."""
    listed = _claude(worktree, "agents", "--json", "--all")
    return next((each for each in json.loads(listed.out) if each.get("id") == short), {})


def _must(folder: str, whose: str, *args: str) -> Ran:
    ran = _claude(folder, *args)
    if ran.code:
        raise CantRun(f"claude {args[0]} failed for {whose}: {ran.said}")
    return ran


def _claude(worktree: str, *args: str) -> Ran:
    return run(["claude", *args], cwd=worktree)
