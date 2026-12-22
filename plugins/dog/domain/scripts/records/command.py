"""The command line of records: each subcommand's arguments, and what it prints."""

from __future__ import annotations

import json
from collections.abc import Sequence
from functools import partial
from typing import Callable, TextIO

from command_line import Outside
from fault import Answer, Refused, answered

from records import clone, knowledge, name, piece, pieces, private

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
    "Each takes dog's data folder in CLAUDE_PLUGIN_DATA. repository name keeps the"
    " private repository's name that the user gave on this computer, or, given none, prints the"
    " one kept.\n"
)


def main(argv: Sequence[str], given: TextIO, outside: Outside) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    return answered("records", partial(run, list(argv[2:]), given, outside))


def _sync(_: list[str], __: TextIO, outside: Outside) -> Answer:
    with private.held(private.of(outside)) as folder:
        unreached = private.take_in(folder) or clone.send(folder)
        printed = f"{folder}\n{knowledge.shown(folder)}"
    warned = (
        "records: GitHub can't be reached, so the clone may miss what other computers kept since"
        f" its last sync: {unreached}\n"
    )
    return 0, printed, warned if unreached else ""


def _show_repository(_: list[str], __: TextIO, outside: Outside) -> Answer:
    repository = name.of(private.data_of(outside), name.REPOSITORY)
    return 0, f"{repository}\n" if repository else "", ""


def _name_repository(args: list[str], _: TextIO, outside: Outside) -> Answer:
    repository = args[0]
    if not piece.is_repository(repository):
        raise Refused(
            f"{repository!r} isn't a repository of GitHub's, as <owner>/<name>, such as"
            " lovaizu/double: ask the user for its owner too."
        )
    name.keep(private.data_of(outside), name.REPOSITORY, repository)
    return 0, f"named: {repository} as the private repository on this computer\n", ""


def _name_session(args: list[str], _: TextIO, outside: Outside) -> Answer:
    session = args[0].strip()
    if not session:
        raise Refused(
            "the session's name is empty: give dog's session's name as ListAgents lists it."
        )
    name.keep(private.data_of(outside), name.SESSION, session)
    return 0, f"named: {session} as dog's session on this computer\n", ""


def _keep(_: list[str], given: TextIO, outside: Outside) -> Answer:
    held = knowledge.check(given.read())

    def write(folder: str) -> None:
        knowledge.write(folder, held)

    own = private.of(outside)
    return 0, private.keep(own, knowledge.FILE, "Keep the user's knowledge", write), ""


def _take(args: list[str], _: TextIO, outside: Outside) -> Answer:
    return 0, pieces.take(outside, *args), ""


def _stop(args: list[str], _: TextIO, outside: Outside) -> Answer:
    return 0, pieces.stop(outside, *args), ""


def _end(args: list[str], _: TextIO, outside: Outside) -> Answer:
    return 0, pieces.end(outside, *args), ""


def _note(args: list[str], given: TextIO, outside: Outside) -> Answer:
    return 0, pieces.note(outside, *args, given=given.read()), ""


def _text(args: list[str], _: TextIO, outside: Outside) -> Answer:
    return 0, pieces.text_of(outside, *args), ""


def _list(_: list[str], __: TextIO, outside: Outside) -> Answer:
    lines = (
        json.dumps({"repository": each.repository, "branch": each.branch, **each.record._asdict()})
        for each in pieces.all_under_way(outside)
    )
    return 0, "".join(f"{line}\n" for line in lines), ""


# By a subcommand's two words and how many arguments it's run with, its words among them.
_SUBCOMMANDS: dict[tuple[object, ...], Callable[[list[str], TextIO, Outside], Answer]] = {
    ("repository", "sync", 2): _sync,
    ("repository", "name", 2): _show_repository,
    ("repository", "name", 3): _name_repository,
    ("knowledge", "keep", 2): _keep,
    ("session", "name", 3): _name_session,
    ("piece", "take", 4): _take,
    ("piece", "note", 4): _note,
    ("piece", "text", 4): _text,
    ("piece", "stop", 4): _stop,
    ("piece", "end", 4): _end,
    ("piece", "list", 2): _list,
}
