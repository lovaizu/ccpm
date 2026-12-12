"""Where the work stands in its flow, which moves one way only: on to the next stage, once nothing
is left to make or mend in the one it stands in and the word that stage waits on is given."""

from __future__ import annotations

from steering.record import Steering


def staged(steering: Steering) -> None:
    """A mend found after its stage ended goes in the stage where the work stands, as the work
    never moves back."""
    raise NotImplementedError("flow.staged")


def signed(steering: Steering, word: str) -> Steering:
    raise NotImplementedError("flow.signed")


def moved(steering: Steering) -> Steering:
    """Each write of the steering ends with it, so that whichever write meets the condition moves
    the work, and no part but steering decides where the work stands."""
    raise NotImplementedError("flow.moved")
