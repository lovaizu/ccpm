"""How long the journal lasts: from the first entry of a flow's hearing until that flow ends, so
that the tree that the merge brings holds none of it."""

from __future__ import annotations

from place import WorkPlace

from steering.stages import Flow


def open_for(flow: Flow) -> None:
    # TODO(rn@ccpm): task 003 builds the refusal of an entry once the flow has ended, which
    # journal.added asks before it adds one.
    raise NotImplementedError("steering.lasting.open_for")


def removed_at_end(work: WorkPlace, flow: Flow) -> None:
    """Leaves each other work's records as they are, as the work's branch may hold an earlier
    work's."""
    # TODO(rn@ccpm): task 003 builds the journal's removal.
    raise NotImplementedError("steering.lasting.removed_at_end")
