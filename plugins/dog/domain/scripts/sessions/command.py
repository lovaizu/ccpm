"""Decides what each of sessions' subcommands does with a piece's session or a mend's worktree on
this computer, and which way runs it: herdr where dog's conversation runs in herdr, and Claude
Code's background sessions where it doesn't, each an Adapter behind start and stop, so that dog
works the same with either."""

from __future__ import annotations

import os
from collections.abc import Sequence
from typing import Callable, TextIO

from records.command import Answer, Outside
from records.fault import CantRun, Refused

from sessions import background, checkout, herdr, mend, register
from sessions.register import Launch, Piece, Session

# TODO(rn@ccpm): rn's start that carries the piece's text from records, rn's stop with the wait
# for a push since it, the knowledge hook's renewal at each compaction and clear, and the pick-up of
# a piece's worktree from all it pushed, as dev/dog/architecture.md's S1, S2, and S3 give them.
USAGE = (
    "usage: sessions session start <owner>/<repository> <branch> <checkout>"
    "   (the first word on stdin)\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "Each takes dog's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_WAYS = {herdr.WAY: herdr, background.WAY: background}
# The data folder that Claude Code gives dog where dog's conversation loads it by --plugin-dir,
# as dog@inline. Each piece's session then loads dog by the same folder, so that its hooks read
# that same data folder.
_INLINE = "dog-inline"
_PLUGIN = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
)
_WORKTREES = "worktrees"


def main(argv: Sequence[str], given: TextIO, outside: Outside) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    try:
        return run(list(argv[2:]), given, outside)
    except Refused as refused:
        return 1, "", f"sessions: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"sessions: {stopped}\n"


def _start(args: list[str], given: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    repository, branch, folder = args
    piece = Piece(repository, branch, os.path.abspath(folder))
    if register.read(data, repository, branch):
        raise Refused(
            f"{piece.named} has a session on this computer already: stop it by session stop first."
        )
    checkout.check(piece.checkout, repository)
    word = _word(given)
    checkout.prepare(piece.checkout, branch)
    worktree = _own_worktree(data, repository, branch)
    way = herdr if _in_herdr(outside) else background
    session = way.start(Launch(piece, word, _claude(data), worktree))
    register.write(data, session)
    return 0, session.worktree + "\n", ""


def _stop(args: list[str], _: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    unpushed = checkout.unpushed(session.worktree)
    if unpushed:
        raise Refused(
            f"{session.worktree} holds {unpushed}: have the session push all it made, as rn's stop"
            " does, and stop it then."
        )
    _WAYS[session.way].stop(session)
    register.remove(data, session.piece)
    return 0, "", ""


def _make(args: list[str], _: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    repository, failing, branch, folder = args
    own = _own_worktree(data, repository, branch)
    made = mend.make(
        data, Piece(repository, branch, os.path.abspath(folder)), failing, own, _in_herdr(outside)
    )
    return 0, made + "\n", ""


def _remove(args: list[str], _: TextIO, outside: Outside) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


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


def _word(given: TextIO) -> str:
    word = given.read().strip()
    if not word:
        raise Refused("the word on stdin is empty: give it in a here-document, as <<'EOF'.")
    return word


_SUBCOMMANDS: dict[tuple[object, ...], Callable[[list[str], TextIO, Outside], Answer]] = {
    ("session", "start", 5): _start,
    ("session", "stop", 4): _stop,
    ("mend", "make", 6): _make,
    ("mend", "remove", 4): _remove,
}
