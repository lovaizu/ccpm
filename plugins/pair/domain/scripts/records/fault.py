"""How records says what stopped it, so that whoever ran it knows who can clear it."""

from __future__ import annotations


class Refused(Exception):
    """A write that records won't make as asked, said so that whoever ran it can mend its input."""


class CantRun(Exception):
    """A step that couldn't run, said so that records claims nothing it didn't do."""
