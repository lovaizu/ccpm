"""What the journal holds of each entry, and in what order: the user's words or a turn of the work's
course, each kept as given, after those before it."""

from __future__ import annotations

from place import WorkPlace

from steering.stages import Flow


def added(work: WorkPlace, flow: Flow, kind: str, words: str, schemas: str) -> str:
    """The words stay as given, as the user reads their own words again, not a summary of them.
    Gives the journal's path, so that the orchestrator can tell the user where their words lie."""
    # TODO(rn@ccpm): task 003 builds the entry's addition, taken only while lasting.open_for finds
    # the flow going on.
    raise NotImplementedError("steering.journal.added")


def shown(work: WorkPlace, schemas: str) -> str:
    # TODO(rn@ccpm): task 003 builds the journal's showing.
    raise NotImplementedError("steering.journal.shown")
