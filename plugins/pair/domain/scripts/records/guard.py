"""Which tool calls the guard refuses: each that would write into the clone of the private
repository, or reach it or the repository on GitHub from a shell, other than a run of records
alone, as an instruction to write by records is only advice."""

from __future__ import annotations

import itertools
import os
import re
import shlex
from collections.abc import Mapping
from typing import Any, NamedTuple

_WRITE = (
    "pair's guard: {path} lies in the clone of pair's private repository, which only pair's"
    " records script writes, so that no secret enters it. Keep a lesson or a piece's record by"
    " records: `python3 {records}` lists its subcommands."
)
_SHELL = (
    "pair's guard: this command reaches pair's private repository, which only pair's records"
    " script writes, so that no secret enters it. Run `python3 {records}` alone, with any input"
    " in a here-document whose word is quoted, such as <<'EOF', and read the repository's files"
    " with Read."
)
# A word that the shell takes as is, so that the here-document's text reaches records unexpanded.
_HEREDOC = re.compile(r"\s<<\s*(['\"])(\w+)\1\s*\Z")
_SETTING = re.compile(r"(CLAUDE_PLUGIN_DATA|CLAUDE_PLUGIN_OPTION_REPOSITORY)=")
_OPERATOR = set("();<>|&")
_EXPANDED = ("$", "`")


class Guarded(NamedTuple):
    clones: str
    records: str
    repository: str | None


def refusal(call: Mapping[str, Any], guarded: Guarded) -> str | None:
    given, cwd = call["tool_input"], call["cwd"]
    if call["tool_name"] == "Bash":
        command = given["command"]
        reaches = not _runs_records(command, guarded.records) and _reaches(command, cwd, guarded)
        return _SHELL.format(records=guarded.records) if reaches else None
    path = given.get("file_path") or given["notebook_path"]
    if _inside(os.path.join(cwd, path), guarded.clones):
        return _WRITE.format(path=path, records=guarded.records)
    return None


def _reaches(command: str, cwd: str, guarded: Guarded) -> bool:
    from_home = os.path.join("~", os.path.relpath(guarded.clones, os.path.expanduser("~")))
    named = [guarded.clones, from_home, *([guarded.repository] if guarded.repository else [])]
    said = command.lower()
    return _inside(cwd, guarded.clones) or any(name.lower() in said for name in named)


def _runs_records(command: str, records: str) -> bool:
    head, _, document = command.partition("\n")
    heredoc = _HEREDOC.search(head)
    try:
        words = shlex.split(head[: heredoc.start()] if heredoc else head)
    except ValueError:
        return False
    run = list(itertools.dropwhile(_SETTING.match, words))
    if any(map(_expanded, words)) or len(run) < 2 or run[0] != "python3":
        return False
    return _same(run[1], records) and _ends_with(document, heredoc.group(2) if heredoc else None)


def _ends_with(document: str, word: str | None) -> bool:
    lines = document.split("\n")
    if word is None:
        return not document.strip()
    return word in lines and not "\n".join(lines[lines.index(word) + 1 :]).strip()


def _expanded(word: str) -> bool:
    return any(mark in word for mark in _EXPANDED) or bool(set(word) & _OPERATOR)


def _same(path: str, other: str) -> bool:
    return os.path.realpath(path) == os.path.realpath(other)


def _inside(path: str, folder: str) -> bool:
    path, folder = os.path.realpath(path), os.path.realpath(folder)
    return os.path.commonpath([path, folder]) == folder
