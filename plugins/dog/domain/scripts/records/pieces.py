"""What each act on a piece, such as its take, its stop, and its end, does with its record in the
private repository, for the records script and the sessions script alike."""

from __future__ import annotations

import os
from typing import Callable

from command_line import Outside
from fault import Refused

from records import knowledge, name, piece, private, text
from records.private import Private


def take(outside: Outside, repository: str, branch: str) -> str:
    return _decided_at_once(private.of(outside), repository, branch, piece.taken, "runs on")


def stop(outside: Outside, repository: str, branch: str) -> str:
    return _decided_at_once(private.of(outside), repository, branch, piece.stopped, "stops on")


def activate(outside: Outside, repository: str, branch: str) -> str:
    return _decided_at_once(
        private.of(outside), repository, branch, piece.activated, "is made active on"
    )


def deactivate(outside: Outside, repository: str, branch: str) -> str:
    return _decided_at_once(
        private.of(outside), repository, branch, piece.deactivated, "is made inactive on"
    )


def forget(outside: Outside, repository: str, branch: str) -> str:
    """For a piece whose first session never started."""
    return _decided_at_once(
        private.of(outside), repository, branch, piece.never_started, "never started on"
    )


def note(outside: Outside, repository: str, branch: str, given: str) -> str:
    noted = piece.note_from(given)
    path = _in(piece.WORK, repository, branch)
    named = piece.named(repository, branch)
    own = private.of(outside)

    def write(clone: str) -> None:
        record = os.path.join(clone, path)
        piece.write(record, piece.noted(piece.read(record), named, own.computer, noted))

    return private.keep(own, path, f"Note how {named} goes", write)


def end(outside: Outside, repository: str, branch: str) -> str:
    under_way = _in(piece.WORK, repository, branch)
    archived = _in(piece.ARCHIVE, repository, branch)
    named = piece.named(repository, branch)
    own = private.of(outside)

    def write(clone: str) -> None:
        record = os.path.join(clone, under_way)
        ended = piece.ended(piece.read(record), named, own.computer)
        piece.write(os.path.join(clone, archived), ended)
        os.remove(record)

    return private.keep(own, archived, f"{named} ends", write)


def has_ended(outside: Outside, repository: str, branch: str) -> bool:
    """Read in the clone as the last sync left it, as the list of the pieces under way is."""
    path = _in(piece.ARCHIVE, repository, branch)
    with private.held(private.of(outside)) as clone:
        return os.path.isfile(os.path.join(clone, path))


def text_of(outside: Outside, repository: str, branch: str) -> str:
    """Taken in from GitHub first, so that what another computer kept reaches the piece at its next
    start or renewal, and as the clone holds it where GitHub can't be reached, so that the session
    goes on."""
    path = _in(piece.WORK, repository, branch)
    named = piece.named(repository, branch)
    own = private.of(outside)
    dogs_session = name.of(own.data, name.SESSION)
    if dogs_session is None:
        raise Refused(
            "dog's session has no name kept on this computer, by which the piece's session asks it"
            " for a review: keep it by records session name <name> first."
        )
    with private.held(own) as clone:
        private.take_in(clone)
        known = knowledge.held(clone)
        record = piece.under_way(piece.read(os.path.join(clone, path)), named)
    return text.of(known, record, named, dogs_session)


def all_under_way(outside: Outside) -> list[piece.UnderWay]:
    with private.held(private.of(outside)) as clone:
        return piece.all_under_way(clone)


def check_runs_here(outside: Outside, repository: str, branch: str) -> None:
    """Read in the clone as the last take left it, so that a piece's session starts only where
    dog's records hold the piece on this computer."""
    path = _in(piece.WORK, repository, branch)
    own = private.of(outside)
    with private.held(own) as clone:
        held = piece.read(os.path.join(clone, path))
    piece.running_here(held, piece.named(repository, branch), own.computer)


def _decided_at_once(
    own: Private,
    repository: str,
    branch: str,
    decide: Callable[[piece.Record | None, str, str], piece.Record | None],
    goes: str,
) -> str:
    path = _in(piece.WORK, repository, branch)
    named = piece.named(repository, branch)

    def write(clone: str) -> None:
        record = os.path.join(clone, path)
        decided = decide(piece.read(record), named, own.computer)
        if decided is None:
            os.remove(record)
        else:
            piece.write(record, decided)

    return private.send_at_once(own, path, f"{named} {goes} {own.computer}", write)


def _in(folder: str, repository: str, branch: str) -> str:
    return f"{folder}/{piece.path_of(repository, branch)}"
