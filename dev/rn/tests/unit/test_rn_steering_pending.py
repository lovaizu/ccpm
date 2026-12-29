from __future__ import annotations

import rn_files
from steering.pending import with_fact


def test_a_fact_that_waits_is_taken_once() -> None:
    """Given a steering where a fact waits.
    When that fact is taken again.
    Then it waits once."""
    held = {**rn_files.steering(), "facts": ["a"]}
    assert with_fact(held, "a") == held


def test_a_fact_that_a_decomposer_already_has_waits_again() -> None:
    """Given a steering with a fact that a decomposer was started with.
    When that fact is taken again.
    Then it waits for the next plan, as the plan still out may have missed it."""
    held = {**rn_files.steering(), "asked": ["a"]}
    assert with_fact(held, "a") == {**held, "facts": ["a"]}
