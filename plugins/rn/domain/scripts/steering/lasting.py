"""How long the journal lasts: from the first entry of a flow's hearing until that flow ends, so
that the tree that the merge brings holds none of it."""

from __future__ import annotations

import contextlib
import os

from fault import Wrong
from place import WorkPlace

from steering.stages import Flow


def open_for(flow: Flow) -> None:
    if _ended(flow):
        raise Wrong(
            "the work's flow has ended, and its journal with it; to keep the user's words on a need"
            " made now, open the new target's hearing first, with an aim whose flow gives the"
            " stages' names alone, then add them"
        )


def removed_at_end(work: WorkPlace, flow: Flow) -> None:
    """Leaves each other work's records as they are, as the work's branch may hold an earlier
    work's."""
    if _ended(flow):
        with contextlib.suppress(FileNotFoundError):
            os.remove(work.journal)


def _ended(flow: Flow) -> bool:
    return "at" not in flow
