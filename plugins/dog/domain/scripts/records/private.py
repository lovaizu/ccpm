"""When what records writes to the private repository reaches GitHub, and what becomes of a write
that can't."""

from __future__ import annotations

from contextlib import AbstractContextManager
from typing import Callable, NamedTuple

from command_line import Outside, data_folder
from fault import CantRun, Refused

from records import about, clone, name

_ASK = (
    "the user names their private repository on each computer where dog runs: ask them for it,"
    " as <owner>/<name>, and keep their answer by records repository name <owner>/<name>."
)


class Private(NamedTuple):
    data: str
    repository: str
    url: str
    computer: str


def data_of(outside: Outside) -> str:
    return data_folder(outside, "run records with dog's data folder in it, as dog's skill gives it")


def of(outside: Outside) -> Private:
    data = data_of(outside)
    repository = name.of(data, name.REPOSITORY)
    if not repository:
        raise Refused(_ASK)
    url = f"{outside.github}/{repository}.git"
    return Private(data, repository, url, name.of_computer(data, outside.hostname))


def held(private: Private) -> AbstractContextManager[str]:
    return clone.held(private.data, private.repository, private.url)


def take_in(folder: str) -> str | None:
    """The README written after each take-in, so that it never covers one on GitHub."""
    unreached = clone.take_in(folder)
    about.write_where_missing(folder)
    clone.commit(folder, "Write the README of dog's records")
    return unreached


def keep(private: Private, path: str, message: str, write: Callable[[str], None]) -> str:
    """Written on what GitHub last held, so that a write's check of which computer runs a piece
    sees what another computer sent; committed at once, and sent with the next write where GitHub
    can't be reached, so that a write made offline reaches the other computers once it can."""
    with held(private) as folder:
        unreached = take_in(folder)
        write(folder)
        clone.commit(folder, message)
        unreached = unreached or clone.send(folder)
    if unreached:
        return (
            f"kept, not sent: {path}, as GitHub can't be reached: {unreached}. The next write"
            " sends it.\n"
        )
    return _sent(path)


def send_at_once(private: Private, path: str, message: str, write: Callable[[str], None]) -> str:
    """Sent before the piece goes on, and refused where GitHub's record isn't known, so that when
    two computers act on one piece at once, one alone goes on with it."""
    with held(private) as folder:
        unreached = take_in(folder)
        if unreached:
            raise CantRun(
                "GitHub can't be reached, and only GitHub's record says whether another computer"
                f" took the piece: {unreached}"
            )
        before = clone.head(folder)
        write(folder)
        clone.commit(folder, message)
        turned_down = clone.send(folder)
        if turned_down:
            clone.back_to(folder, before)
            raise CantRun(f"GitHub didn't take {path}: {turned_down}")
    return _sent(path)


def _sent(path: str) -> str:
    return f"sent: {path}\n"
