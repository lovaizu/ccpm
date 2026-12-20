"""Decides what each of sessions' subcommands does with a piece's session or a mend's worktree on
this computer, and which way runs it: herdr where dog's conversation runs in herdr, and Claude
Code's background sessions where it doesn't, each an Adapter behind start, say, and stop, so that
dog works the same with either."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any, Callable, TextIO

from clock import SYSTEM, Clock
from records.command import Answer, Outside, text_of
from records.fault import CantRun, Refused

from sessions import background, checkout, ending, herdr, mend, register
from sessions.register import Launch, Piece, Session

USAGE = (
    "usage: sessions session check <owner>/<repository> <branch> <checkout>\n"
    "       sessions session start <owner>/<repository> <branch> <checkout>\n"
    "                                    (the request on stdin, or nothing to go on where the\n"
    "                                    piece stood)\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions session renew   (Claude Code's input of SessionStart on stdin)\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "Each takes dog's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_WAYS = {herdr.WAY: herdr, background.WAY: background}
# rn's own start, which takes the request, or nothing where rn goes on with the run that the
# worktree's records hold.
_START = "/rn:up"
# The data folder that Claude Code gives dog where dog's conversation loads it by --plugin-dir,
# as dog@inline. Each piece's session then loads dog by the same folder, so that its hooks read
# that same data folder.
_INLINE = "dog-inline"
_PLUGIN = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
)
_WORKTREES = "worktrees"

_Run = Callable[[list[str], TextIO, Outside, Clock], Answer]


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    try:
        return run(list(argv[2:]), given, outside, clock)
    except Refused as refused:
        return 1, "", f"sessions: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"sessions: {stopped}\n"


def _check(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    _startable(_data(outside), _piece(args))
    return 0, "", ""


def _start(args: list[str], given: TextIO, outside: Outside, _: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args)
    _startable(data, piece)
    request = given.read().strip()
    start = f"{_START} {request}" if request else _START
    word = f"{start}\n\n{text_of(outside, piece.repository, piece.branch)}"
    checkout.prepare(piece.checkout, piece.branch)
    worktree = _own_worktree(data, piece.repository, piece.branch)
    way = herdr if _in_herdr(outside) else background
    session = way.start(Launch(piece, word, _claude(data), worktree))
    register.write(data, session)
    return 0, session.worktree + "\n", ""


def _stop(args: list[str], _: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    way = _WAYS[session.way]
    ending.ended(session, way.say, clock)
    way.stop(session)
    register.remove(data, session.piece)
    return 0, "", ""


def _renew(_: list[str], given: TextIO, outside: Outside, __: Clock) -> Answer:
    hook: dict[str, Any] = json.loads(given.read())
    session = register.find(_data(outside), hook["cwd"])
    if session is None:
        return 0, "", ""
    piece = session.piece
    renewed = {
        "hookEventName": "SessionStart",
        "additionalContext": text_of(outside, piece.repository, piece.branch),
    }
    return 0, json.dumps({"hookSpecificOutput": renewed}) + "\n", ""


def _make(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    repository, failing, branch, folder = args
    own = _own_worktree(data, repository, branch)
    made = mend.make(
        data, Piece(repository, branch, os.path.abspath(folder)), failing, own, _in_herdr(outside)
    )
    return 0, made + "\n", ""


def _remove(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


def _piece(args: list[str]) -> Piece:
    repository, branch, folder = args
    return Piece(repository, branch, os.path.abspath(folder))


def _startable(data: str, piece: Piece) -> None:
    if register.read(data, piece.repository, piece.branch):
        raise Refused(
            f"{piece.named} has a session on this computer already: stop it by session stop first."
        )
    checkout.check(piece.checkout, piece.repository)


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run sessions with dog's data folder in it.")
    return data


def _own_worktree(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _WORKTREES, *repository.split("/"), *branch.split("/"))


def _claude(data: str) -> tuple[str, ...]:
    return ("--plugin-dir", _PLUGIN) if os.path.basename(data) == _INLINE else ()


def _in_herdr(outside: Outside) -> bool:
    return outside.environ.get("HERDR_ENV") == "1"


def _session(data: str, args: list[str]) -> Session:
    session = register.read(data, *args)
    if session is None:
        raise Refused(
            f"no session of {args[0]} {args[1]} runs on this computer: start it by session start."
        )
    return session


_SUBCOMMANDS: dict[tuple[object, ...], _Run] = {
    ("session", "check", 5): _check,
    ("session", "start", 5): _start,
    ("session", "stop", 4): _stop,
    ("session", "renew", 2): _renew,
    ("mend", "make", 6): _make,
    ("mend", "remove", 4): _remove,
}
