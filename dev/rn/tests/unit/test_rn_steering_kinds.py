from __future__ import annotations

import rn_files
from steering.kinds import given

GUIDE = {**rn_files.TASKS[1], "id": rn_files.GUIDE_ID, "stage": "refactoring"}


def test_code_is_refactored_by_each_best_practice_that_made_it() -> None:
    """Given the basic flow whole, standing in the refactoring, and its task of code.
    When the kinds that its refactorer is given are asked.
    Then they're software-design, test-design, code, and test-implementation, in that order, as
    the design and development and tests made the code by them."""
    flow = rn_files.held_flow(rn_files.HELD, "refactoring")
    task = {"id": "005", **rn_files.REFACTORING}
    assert given(flow, task) == ["software-design", "test-design", "code", "test-implementation"]


def test_a_document_is_refactored_by_its_own_kind() -> None:
    """Given the basic flow whole, standing in the refactoring, and its task of the guide, a
    readme.
    When the kinds that its refactorer is given are asked.
    Then it's readme alone."""
    flow = rn_files.held_flow(rn_files.HELD, "refactoring")
    assert given(flow, GUIDE) == ["readme"]
