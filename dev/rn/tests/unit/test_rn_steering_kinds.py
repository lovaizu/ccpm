from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering.kinds import given

ARCHITECTURE = {"id": "001", **rn_files.ARCHITECTURE}
WITHOUT_PROTOTYPE = [
    {"stage": "hearing", "word": "given"},
    {"stage": "requirements", "word": "awaited"},
    {"stage": "design"},
]
GUIDE = {"id": rn_files.GUIDE_ID, **rn_files.TASKS[1]}


def task_of(kind: str, stage: str) -> dict[str, Any]:
    return {"id": "001", "task": rn_files.TASKS[0]["task"], "kind": kind, "stage": stage}


def test_the_requirements_with_no_prototype_take_the_architecture_alone() -> None:
    """Given a flow whose requirements keep no prototype, standing in them, and their task of the
    architecture.
    When the kinds that its roles are given are asked.
    Then it's architecture alone."""
    flow = rn_files.held_flow(WITHOUT_PROTOTYPE, "requirements")
    assert given(flow, ARCHITECTURE) == ["architecture"]


@pytest.mark.parametrize("kind", ["architecture", "code"])
def test_the_requirements_with_a_prototype_take_the_architecture_and_code(kind: str) -> None:
    """Given the basic flow whole, its requirements keeping a prototype, standing in them, and
    their task, named by the architecture or by the prototype's code.
    When the kinds that its roles are given are asked.
    Then they're architecture and code, in that order, as the task makes both together."""
    flow = rn_files.standing_at("requirements")
    assert given(flow, task_of(kind, "requirements")) == ["architecture", "code"]


@pytest.mark.parametrize("kind", ["software-design", "test-design"])
def test_the_design_takes_the_software_design_and_the_test_design_in_one_task(kind: str) -> None:
    """Given the basic flow whole, standing in the design, and its task, named by either of its
    kinds.
    When the kinds that its roles are given are asked.
    Then they're software-design and test-design, in that order, as the one task makes both."""
    flow = rn_files.standing_at("design")
    assert given(flow, task_of(kind, "design")) == ["software-design", "test-design"]


def test_development_and_tests_take_code_and_test_implementation() -> None:
    """Given the basic flow whole, standing in development and tests, and its task of code.
    When the kinds that its roles are given are asked.
    Then they're code and test-implementation, in that order, as the task makes the code with its
    tests."""
    flow = rn_files.standing_at("development-and-tests")
    assert given(flow, task_of("code", "development-and-tests")) == [
        "code",
        "test-implementation",
    ]


@pytest.mark.parametrize("stage", ["development-and-tests", "inspection"])
def test_a_deliverable_of_a_kind_the_stage_does_not_make_takes_its_own_kind(stage: str) -> None:
    """Given the basic flow whole, standing in development and tests or in the inspection, and a
    task of the guide, a readme, in that stage.
    When the kinds that its roles are given are asked.
    Then it's readme alone, as the task makes only the guide."""
    flow = rn_files.standing_at(stage)
    assert given(flow, {**GUIDE, "stage": stage}) == ["readme"]


@pytest.mark.parametrize(
    ("kind", "kinds"),
    [
        ("code", ["code", "test-implementation"]),
        ("test-implementation", ["code", "test-implementation"]),
        ("software-design", ["software-design", "test-design"]),
        ("architecture", ["architecture"]),
        ("readme", ["readme"]),
    ],
)
def test_a_task_of_the_uat_takes_what_its_kind_is_made_by(kind: str, kinds: list[str]) -> None:
    """Given the basic flow whole, standing in the UAT, and a task there of code, its tests, the
    software design, the architecture, or a readme.
    When the kinds that its roles are given are asked.
    Then they're the kinds that the stage making its kind gives together, as what the UAT finds
    is made as well as before."""
    flow = rn_files.standing_at("uat")
    assert given(flow, task_of(kind, "uat")) == kinds


def test_code_is_refactored_by_each_best_practice_that_made_it() -> None:
    """Given the basic flow whole, standing in the refactoring, and its task of code.
    When the kinds that its refactorer is given are asked.
    Then they're software-design, test-design, code, and test-implementation, in that order, as
    the design and development and tests made the code by them."""
    flow = rn_files.standing_at("refactoring")
    task = {"id": "005", **rn_files.REFACTORING}
    assert given(flow, task) == ["software-design", "test-design", "code", "test-implementation"]


@pytest.mark.parametrize(
    ("stages", "kinds"),
    [
        (
            [
                {"stage": "hearing", "word": "given"},
                {"stage": "requirements", "word": "awaited", "prototype": True},
                {"stage": "development-and-tests", "word": "awaited"},
                {"stage": "refactoring"},
            ],
            ["code", "test-implementation"],
        ),
        (
            [
                {"stage": "hearing", "word": "given"},
                {"stage": "requirements", "word": "awaited", "prototype": True},
                {"stage": "refactoring"},
            ],
            ["code"],
        ),
    ],
    ids=["skipping-the-design", "a-prototype-alone"],
)
def test_code_in_a_flow_that_skips_the_design_is_refactored_by_what_made_it(
    stages: list[dict[str, Any]], kinds: list[str]
) -> None:
    """Given a flow standing in the refactoring, with its task of code, whose requirements kept a
    prototype, then development and tests with no design, or the prototype alone with neither.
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
