"""What the journal holds of each entry, and in what order: the user's words or a turn of the work's
course, each kept as given, after those before it."""

from __future__ import annotations

import json
import os
from typing import Any

import form
from fault import Wrong
from place import WorkPlace

from steering import lasting
from steering.stages import Flow

_KINDS = ("said", "course")


def added(work: WorkPlace, flow: Flow, kind: str, words: str, schemas: str) -> str:
    """The words stay as given, as the user reads their own words again, not a summary of them.
    Gives the journal's path, so that the orchestrator can tell the user where their words lie."""
    if kind not in _KINDS:
        raise Wrong(f"the entry's kind {kind!r} isn't one the journal keeps; give said or course")
    if not words.strip():
        raise Wrong("the words are empty; give the user's words as said, or the turn, on stdin")
    lasting.open_for(flow)
    journal = _held(work, schemas)
    journal["entries"].append({"kind": kind, "words": words})
    # Whole at each moment, as `steering journal` takes no lock and may read part way.
    writing = f"{work.journal}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        f.write(_text(journal))
    os.replace(writing, work.journal)
    return work.journal


def shown(work: WorkPlace, schemas: str) -> str:
    return _text(_held(work, schemas))


def _held(work: WorkPlace, schemas: str) -> dict[str, Any]:
    if not os.path.isfile(work.journal):
        return {"entries": []}
    return form.held(work.journal, os.path.join(schemas, "journal.schema.json"), "the journal")


def _text(journal: dict[str, Any]) -> str:
    # Unescaped, so that the orchestrator reads the user's words as they said them.
    return json.dumps(journal, indent=2, ensure_ascii=False) + "\n"
