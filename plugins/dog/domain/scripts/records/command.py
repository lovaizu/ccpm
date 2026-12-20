"""Decides what each of records' subcommands does with the user's private repository, so that each
record has one writer, holds its form and no secret, and reaches every computer of the user's."""

from __future__ import annotations

import json
import os
from collections.abc import Mapping, Sequence
from typing import Any, Callable, NamedTuple, TextIO

from records import about, clone, computer, guard, knowledge, name, pair, piece, text
from records.fault import CantRun, Refused

USAGE = (
    "usage: records repository sync   (prints the clone's folder, then the user's values, and\n"
    "                                    the evaluations and arrangements for every piece)\n"
    "       records repository name [<owner>/<name>]\n"
    "       records session name <name>  (the name of dog's session)\n"
    "       records knowledge keep       (the knowledge's JSON on stdin)\n"
    "       records piece take|stop|end <owner>/<repository> <branch>\n"
    "       records piece note <owner>/<repository> <branch>\n"
    "                                    (its evaluations, arrangements, progress, or some of\n"
    "                                    them as JSON on stdin)\n"
    "       records piece text <owner>/<repository> <branch>\n"
    "       records piece list\n"
    "       records guard                (Claude Code's input of PreToolUse on stdin)\n"
    "Each but guard takes dog's data folder in CLAUDE_PLUGIN_DATA. repository name keeps the"
    " private repository's name that the user gave on this computer, or, given none, prints the"
    " one kept, or the one that pair kept on this computer, which it takes over.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_ROOT = "CLAUDE_PLUGIN_ROOT"
_ASK = (
    "the user names their private repository on each computer where dog runs: ask them for it,"
    " as <owner>/<name>, and keep their answer by records repository name <owner>/<name>."
)

Answer = tuple[int, str, str]


class Outside(NamedTuple):
    environ: Mapping[str, str]
    hostname: str
    github: str
    """Where GitHub serves repositories to git, as https://github.com."""


class _Usage(Exception):
    pass


class _Private(NamedTuple):
    data: str
    repository: str
    url: str
    computer: str


def main(argv: Sequence[str], given: TextIO, outside: Outside) -> Answer:
    try:
        return _answered(list(argv), given, outside)
    except _Usage:
        return 2, "", USAGE
    except Refused as refused:
        return 1, "", f"records: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"records: {stopped}\n"


def _answered(argv: list[str], given: TextIO, outside: Outside) -> Answer:
    if argv == ["guard"]:
        return _guard(json.loads(given.read()), outside.environ)
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        raise _Usage
    return run(argv[2:], given, outside)


def _sync(_: list[str], __: TextIO, outside: Outside) -> Answer:
    private = _private_of(outside)
    with clone.held(private.data, private.repository, private.url) as folder:
        unreached = _take_in(folder) or clone.send(folder)
        printed = folder + "\n" + knowledge.shown(folder)
    if unreached:
        warned = (
            "records: GitHub can't be reached, so the clone may miss what other computers kept"
            f" since its last sync: {unreached}\n"
        )
        return 0, printed, warned
    return 0, printed, ""


def _kept_name(_: list[str], __: TextIO, outside: Outside) -> Answer:
    data = _data(outside.environ)
    if name.of(data, name.REPOSITORY) is None:
        pair.take_over(data)
    repository = name.of(data, name.REPOSITORY)
    return 0, f"{repository}\n" if repository else "", ""


def _name(args: list[str], _: TextIO, outside: Outside) -> Answer:
    repository = args[0]
    if not piece.is_repository(repository):
        raise Refused(
            f"{repository!r} isn't a repository of GitHub's, as <owner>/<name>, such as"
            " lovaizu/double: ask the user for its owner too."
        )
    name.keep(_data(outside.environ), name.REPOSITORY, repository)
    return 0, f"named: {repository} as the private repository on this computer\n", ""


def _session_name(args: list[str], _: TextIO, outside: Outside) -> Answer:
    session = args[0].strip()
    if not session:
        raise Refused(
            "the session's name is empty: give dog's session's name as ListAgents lists it."
        )
    name.keep(_data(outside.environ), name.SESSION, session)
    return 0, f"named: {session} as dog's session on this computer\n", ""


def _keep(_: list[str], given: TextIO, outside: Outside) -> Answer:
    held = knowledge.check(given.read())

    def write(folder: str) -> None:
        knowledge.write(folder, held)

    return _kept(_private_of(outside), knowledge.FILE, "Keep the user's knowledge", write)


def _note(args: list[str], given: TextIO, outside: Outside) -> Answer:
    note = piece.note_from(given.read())
    path = f"{piece.WORK}/{piece.path_of(args[0], args[1])}"
    private = _private_of(outside)

    def write(folder: str) -> None:
        held = piece.read(os.path.join(folder, path))
        noted = piece.noted(held, _named(args), private.computer, note)
        piece.write(os.path.join(folder, path), noted)

    return _kept(private, path, f"Note how {_named(args)} goes", write)


def text_of(outside: Outside, repository: str, branch: str) -> str:
    """What `piece text` prints, which the sessions script gives the piece's session too, taken in
    from GitHub first, so that what another computer kept reaches the piece at its next renewal,
    and as the clone holds it where GitHub can't be reached, so that the session goes on."""
    path = f"{piece.WORK}/{piece.path_of(repository, branch)}"
    private = _private_of(outside)
    session = name.of(private.data, name.SESSION)
    if session is None:
        raise Refused(
            "dog's session has no name kept on this computer, by which the piece's session asks it"
            " for a review: keep it by records session name <name> first."
        )
    with clone.held(private.data, private.repository, private.url) as folder:
        _take_in(folder)
        held = knowledge.held(folder)
        record = piece.given(piece.read(os.path.join(folder, path)), f"{repository} {branch}")
    return text.of(held, record, f"{repository} {branch}", session)


def _text(args: list[str], _: TextIO, outside: Outside) -> Answer:
    return 0, text_of(outside, args[0], args[1]), ""


def _list(_: list[str], __: TextIO, outside: Outside) -> Answer:
    private = _private_of(outside)
    with clone.held(private.data, private.repository, private.url) as folder:
        pieces = piece.under_way(folder)
    lines = (
        json.dumps({"repository": each.repository, "branch": each.branch, **each.record._asdict()})
        + "\n"
        for each in pieces
    )
    return 0, "".join(lines), ""


def _end(args: list[str], _: TextIO, outside: Outside) -> Answer:
    relative = piece.path_of(args[0], args[1])
    under_way = f"{piece.WORK}/{relative}"
    ended = f"{piece.ARCHIVE}/{relative}"
    private = _private_of(outside)

    def write(folder: str) -> None:
        held = piece.read(os.path.join(folder, under_way))
        piece.write(os.path.join(folder, ended), piece.ended(held, _named(args), private.computer))
        os.remove(os.path.join(folder, under_way))

    return _kept(private, ended, f"{_named(args)} ends", write)


def _take(args: list[str], _: TextIO, outside: Outside) -> Answer:
    path = _at_once(_private_of(outside), args[0], args[1], piece.taken, "runs on")
    return 0, f"sent: {path}\n", ""


def _stop(args: list[str], _: TextIO, outside: Outside) -> Answer:
    path = _at_once(_private_of(outside), args[0], args[1], piece.stopped, "stops on")
    return 0, f"sent: {path}\n", ""


def check_runs_here(outside: Outside, repository: str, branch: str) -> None:
    """Read in the clone as the last take left it, so that a piece's session starts only where
    dog's records hold the piece on this computer."""
    path = f"{piece.WORK}/{piece.path_of(repository, branch)}"
    private = _private_of(outside)
    with clone.held(private.data, private.repository, private.url) as folder:
        held = piece.read(os.path.join(folder, path))
    piece.running_here(held, f"{repository} {branch}", private.computer)


def take_back(outside: Outside, repository: str, branch: str, never_started: bool) -> None:
    """Where a piece's session failed to start, so that no record holds the piece on a computer
    where no session runs it."""
    if never_started:
        _at_once(_private_of(outside), repository, branch, piece.never_started, "never started on")
    else:
        _at_once(_private_of(outside), repository, branch, piece.stopped, "stops on")


def _at_once(
    private: _Private,
    repository: str,
    branch: str,
    decide: Callable[[piece.Record | None, str, str], piece.Record | None],
    what: str,
) -> str:
    """Sent before the piece goes on, and refused where GitHub's record isn't known, so that when
    two computers act on one piece at once, one alone goes on with it."""
    path = f"{piece.WORK}/{piece.path_of(repository, branch)}"
    named = f"{repository} {branch}"
    with clone.held(private.data, private.repository, private.url) as folder:
        unreached = _take_in(folder)
        if unreached:
            raise CantRun(
                "GitHub can't be reached, and only GitHub's record says whether another computer"
                f" took the piece: {unreached}"
            )
        before = clone.head(folder)
        decided = decide(piece.read(os.path.join(folder, path)), named, private.computer)
        if decided is None:
            os.remove(os.path.join(folder, path))
        else:
            piece.write(os.path.join(folder, path), decided)
        clone.commit(folder, f"{named} {what} {private.computer}")
        turned_down = clone.send(folder)
        if turned_down:
            clone.back_to(folder, before)
            raise CantRun(f"GitHub didn't take {path}: {turned_down}")
    return path


def _kept(private: _Private, path: str, message: str, write: Callable[[str], None]) -> Answer:
    """Written on what GitHub last held, so that a write's check of which computer runs a piece
    sees what another computer sent; committed at once, and sent with the next write where GitHub
    can't be reached, so that a write made offline reaches the other computers once it can."""
    with clone.held(private.data, private.repository, private.url) as folder:
        unreached = _take_in(folder)
        write(folder)
        clone.commit(folder, message)
        unreached = unreached or clone.send(folder)
    if unreached:
        return (
            0,
            (
                f"kept, not sent: {path}, as GitHub can't be reached: {unreached}. The next write"
                " sends it.\n"
            ),
            "",
        )
    return 0, f"sent: {path}\n", ""


def _take_in(folder: str) -> str | None:
    """The README written after each take-in, so that it never covers one on GitHub."""
    unreached = clone.take_in(folder)
    about.write_where_missing(folder)
    clone.commit(folder, "Write the README of dog's records")
    return unreached


def _guard(call: Mapping[str, Any], environ: Mapping[str, str]) -> Answer:
    data = environ.get(_DATA)
    root = environ.get(_ROOT)
    if not (data and root):
        raise CantRun(
            f"the guard can't check the call, as Claude Code gave its hook no {_DATA} or {_ROOT},"
            " which it gives each hook of a plugin."
        )
    guarded = guard.Guarded(
        os.path.join(data, clone.PRIVATE),
        os.path.join(root, "domain", "scripts", "records"),
        name.of(data, name.REPOSITORY),
    )
    reason = guard.refusal(call, guarded)
    if reason is None:
        return 0, "", ""
    decision = {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": reason,
    }
    return 0, json.dumps({"hookSpecificOutput": decision}) + "\n", ""


def _private_of(outside: Outside) -> _Private:
    data = _data(outside.environ)
    repository = name.of(data, name.REPOSITORY)
    if not repository:
        raise Refused(_ASK)
    url = f"{outside.github}/{repository}.git"
    return _Private(data, repository, url, computer.name_of(data, outside.hostname))


def _data(environ: Mapping[str, str]) -> str:
    data = environ.get(_DATA)
    if not data:
        raise Refused(
            f"{_DATA} isn't set: run records with dog's data folder in it, as dog's skill gives it."
        )
    return data


def _named(args: list[str]) -> str:
    return f"{args[0]} {args[1]}"


_SUBCOMMANDS: dict[tuple[object, ...], Callable[[list[str], TextIO, Outside], Answer]] = {
    ("repository", "sync", 2): _sync,
    ("repository", "name", 2): _kept_name,
    ("repository", "name", 3): _name,
    ("knowledge", "keep", 2): _keep,
    ("session", "name", 3): _session_name,
    ("piece", "take", 4): _take,
    ("piece", "note", 4): _note,
    ("piece", "text", 4): _text,
    ("piece", "stop", 4): _stop,
    ("piece", "end", 4): _end,
    ("piece", "list", 2): _list,
}
