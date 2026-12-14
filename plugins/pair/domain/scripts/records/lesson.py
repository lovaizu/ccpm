"""The form of a lesson and of the index made from the lessons, as Claude Code's auto memory keeps
its notes and their index, so that the notes come in as they are."""

from __future__ import annotations

import os
import re

from records import secret
from records.fault import Refused

FOLDER = "knowledge"
# README, so that GitHub shows the list when the folder opens.
_INDEX = "README"
# The index's name before README, taken away at the next remake so that one index stays.
_EARLIER_INDEX = "index"
# Compared with case folded, as macOS's disk takes readme.md for README.md.
_NOT_LESSONS = {_INDEX.casefold(), _EARLIER_INDEX}
_NAME = re.compile(r"[A-Za-z0-9][\w.-]*\Z", re.ASCII)
_FRONT = re.compile(r"\A---\n(.*?)\n---\n", re.DOTALL)
_FIELD = re.compile(r"^(\w+):[ \t]*(.*)$", re.MULTILINE)


def path_of(name: str) -> str:
    if not _NAME.match(name) or name.casefold() in _NOT_LESSONS:
        raise Refused(
            f"{name!r} isn't a lesson's name: give its file name without .md, of letters, digits,"
            " '.', '_', and '-', other than README and index, such as design-before-building."
        )
    return f"{FOLDER}/{name}.md"


def check(text: str) -> None:
    fields = _front(text)
    if not (fields.get("name") and fields.get("description")):
        raise Refused(
            "the lesson's front matter must give its name and description, between lines of ---,"
            " as Claude Code keeps a note, so that the index lists it."
        )
    held = secret.found_in(text)
    if held:
        raise Refused(
            f"the lesson holds what looks like {held}, and pair keeps no secret in the private"
            " repository. Keep the lesson without it, such as by naming where the secret lies."
        )


def write(clone: str, path: str, text: str) -> None:
    os.makedirs(os.path.join(clone, FOLDER), exist_ok=True)
    with open(os.path.join(clone, path), "w", encoding="utf-8") as f:
        f.write(text)
    remake_index(clone)


def remove(clone: str, path: str) -> None:
    file = os.path.join(clone, path)
    if not os.path.isfile(file):
        name = os.path.splitext(os.path.basename(path))[0]
        raise Refused(
            f"no lesson {name!r} is kept: give the name of one that {FOLDER}/{_INDEX}.md lists,"
            " without .md."
        )
    os.remove(file)
    remake_index(clone)


def remake_index(clone: str) -> None:
    folder = os.path.join(clone, FOLDER)
    os.makedirs(folder, exist_ok=True)
    earlier = os.path.join(folder, f"{_EARLIER_INDEX}.md")
    if os.path.exists(earlier):
        os.remove(earlier)
    lines = []
    for file in sorted(os.listdir(folder)):
        if file != f"{_INDEX}.md":
            with open(os.path.join(folder, file), encoding="utf-8") as f:
                fields = _front(f.read())
            lines.append(f"- [{fields['name']}]({file}) — {fields['description']}\n")
    with open(os.path.join(folder, f"{_INDEX}.md"), "w", encoding="utf-8") as f:
        f.write("".join(lines))


def _front(text: str) -> dict[str, str]:
    front = _FRONT.match(text)
    fields = _FIELD.findall(front.group(1)) if front else []
    return {key: _unquoted(value.strip()) for key, value in fields}


def _unquoted(value: str) -> str:
    quoted = len(value) > 1 and value[0] == value[-1] and value[0] in "\"'"
    return value[1:-1] if quoted else value
