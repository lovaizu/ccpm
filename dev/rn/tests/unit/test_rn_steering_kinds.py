from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering.kinds import given

ARCHITECTURE = {"id": "001", **rn_files.ARCHITECTURE}
GUIDE = {"id": rn_files.GUIDE_ID, **rn_files.TASKS[1]}


def task_of(kind: str, stage: str) -> dict[str, Any]:
    return {"id": "001", "task": rn_files.TASKS[0]["task"], "kind": kind, "stage": stage}


def test_the_architecture_in_the_design_takes_its_own_kind_alone() -> None:
    """Given the basic flow whole, standing in the architecture, and its task of the architecture.
    When the kinds that its roles are given are asked.
    Then it's architecture alone."""
    assert given(rn_files.standing_at("architecture"), ARCHITECTURE) == ["architecture"]


@pytest.mark.parametrize("kind", ["software-design", "test-design"])
def test_the_design_takes_the_software_design_and_the_test_design_in_one_task(kind: str) -> None:
    """Given the basic flow whole, standing in the architecture, and its task, named by either of
    its kinds.
    When the kinds that its roles are given are asked.
    Then they're software-design and test-design, in that order, as the one task makes both."""
    flow = rn_files.standing_at("architecture")
    assert given(flow, task_of(kind, "architecture")) == ["software-design", "test-design"]


def test_making_and_testing_take_code_and_test_implementation() -> None:
    """Given the basic flow whole, standing in the construction, and its task of code.
    When the kinds that its roles are given are asked.
    Then they're code and test-implementation, in that order, as the task makes the code with its
    tests."""
    flow = rn_files.standing_at("construction")
    assert given(flow, task_of("code", "construction")) == [
        "code",
        "test-implementation",
    ]


@pytest.mark.parametrize("stage", ["construction", "inspection"])
def test_a_deliverable_of_a_kind_the_stage_does_not_make_takes_its_own_kind(stage: str) -> None:
    """Given the basic flow whole, standing in the construction or in the inspection, and a
    task of the guide, a readme, in that stage.
    When the kinds that its roles are given are asked.
    Then it's readme alone, as the task makes only the guide."""
    flow = rn_files.standing_at(stage)
    assert given(flow, {**GUIDE, "stage": stage}) == ["readme"]


def test_code_is_refactored_by_each_best_practice_that_made_it() -> None:
    """Given the basic flow whole, standing in the refactoring, and its task of code.
    When the kinds that its refactorer is given are asked.
    Then they're software-design, test-design, code, and test-implementation, in that order, as
    the architecture and the construction made the code by them."""
    flow = rn_files.standing_at("refactoring")
    task = {"id": "005", **rn_files.REFACTORING}
    assert given(flow, task) == ["software-design", "test-design", "code", "test-implementation"]


@pytest.mark.parametrize(
    ("stages", "kinds"),
    [
        (
            [
                {"stage": "inception", "word": "given"},
                {"stage": "construction"},
                {"stage": "refactoring"},
            ],
            ["code", "test-implementation"],
        ),
        ([{"stage": "inception", "word": "given"}, {"stage": "refactoring"}], ["code"]),
    ],
    ids=["skipping-the-design", "the-refactoring-alone"],
)
def test_code_in_a_flow_that_skips_the_design_is_refactored_by_what_made_it(
    stages: list[dict[str, Any]], kinds: list[str]
) -> None:
    """Given an older rn's flow with no design, standing in the refactoring, with its task of
    code, after the construction or alone.
    When the kinds that its refactorer is given are asked.
    Then they're code and test-implementation, in that order, or code alone, as only the stages
    the flow took made the code."""
    flow = rn_files.standing_at("refactoring", stages=stages)
    task = {"id": "005", **rn_files.REFACTORING}
    assert given(flow, task) == kinds


def test_a_document_is_refactored_by_its_own_kind() -> None:
    """Given the basic flow whole, standing in the refactoring, and its task of the guide, a
    readme.
    When the kinds that its refactorer is given are asked.
    Then it's readme alone."""
    flow = rn_files.standing_at("refactoring")
    assert given(flow, {**GUIDE, "stage": "refactoring"}) == ["readme"]
