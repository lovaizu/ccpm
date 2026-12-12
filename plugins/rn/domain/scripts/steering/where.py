"""How the line that tells the user where the work stands is built from its flow's words, the line
that each message of the orchestrator's carries as given."""

from __future__ import annotations

from steering.stages import Flow


def told(flow: Flow) -> str:
    raise NotImplementedError("where.told")
