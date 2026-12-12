"""How the user is told where the work stands in its flow, in the line that each message of the
orchestrator's carries as given."""

from __future__ import annotations

from steering.stages import Flow


def told(flow: Flow) -> str:
    raise NotImplementedError("where.told")
