from __future__ import annotations

import pytest
import rn_files
from steering.due import due
from steering.where import told


def test_a_weighing_is_due_where_the_tree_holds_no_target() -> None:
    """Given a steering whose tree has no target, with its tasks.
    When what's due is asked.
    Then the orchestrator's weighing is due."""
    assert due(rn_files.steering(target=False)) == ["weigh"]


def test_the_first_task_is_due_to_make() -> None:
    """Given a steering with the command's task and the guide's.
    When what's due is asked.
    Then the command is due to make, by its id, with its kind and its generator, as it starts with
    a Round of content."""
    assert due(rn_files.steering()) == [f"make\t{rn_files.COMMAND_ID}\tcode\tgenerator"]


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering whose command waits on the orchestrator's weighing.
    When what's due is asked.
    Then the command is due to its weighing."""
    held = rn_files.steering()
    held["tasks"][0]["next"] = "orchestrator"
    assert due(held) == [f"make\t{rn_files.COMMAND_ID}\tcode\torchestrator"]


def test_a_target_deep_in_the_tree_is_found() -> None:
    """Given a steering whose target lies under a smaller opportunity, and no task left.
    When what's due is asked.
    Then the target's hand-over is due."""
    held = rn_files.steering(ids=())
    picked = held["ost"]["opportunities"].pop(0)
    held["ost"]["opportunities"][0]["children"] = [picked]
    assert due(held) == [f"hand-over\t{rn_files.SOLUTION}"]


@pytest.mark.parametrize(
    ("stage", "line"),
    [
        (None, f"hand-over\t{rn_files.SOLUTION}"),
        ("trying", f"trying\t{rn_files.SOLUTION}"),
        ("enough", "inspect"),
        ("inspected", "ended"),
    ],
    ids=["hand-over", "trying", "inspect", "ended"],
)
def test_once_no_task_is_left_the_stage_says_whats_due(stage: str | None, line: str) -> None:
    """Given a steering with no task left, at a stage or before any.
    When what's due is asked.
    Then the hand-over, the user's try, the inspection, or the work's end is due."""
    assert due(rn_files.steering(ids=(), stage=stage)) == [line]


ARCHITECTURE = {**rn_files.ARCHITECTURE, "next": "generator"}
SKELETON = {**rn_files.SKELETON, "next": "generator"}


def test_the_hearing_is_due_while_it_waits_on_the_users_agreement() -> None:
    """Given a steering with no tree, whose one flow holds the hearing alone, its agreement
    awaited.
    When what's due is asked.
    Then the hearing is due, then the line for the user that the flow builds."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([], [flow], with_ost=False)) == ["hear", told(flow)]


def test_the_first_task_of_the_stage_where_the_work_stands_is_due_to_make() -> None:
    """Given a steering standing in the requirements, holding the design's task, then the
    requirements' task.
    When what's due is asked.
    Then the requirements' task is due to make, by its id, with its kind and its generator, as
    the design's waits on its stage, then the line."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([SKELETON, ARCHITECTURE], [flow])
    assert due(held) == ["make\t002\tarchitecture\tgenerator", told(flow)]


@pytest.mark.parametrize(
    ("at", "word", "line"),
    [
        ("requirements", "awaited", "hand-over\trequirements"),
        ("development-and-tests", "handed", "waiting\tdevelopment-and-tests"),
        ("inspection", "awaited", "inspect"),
        (None, None, "ended"),
    ],
    ids=["hand-over", "waiting", "inspect", "ended"],
)
def test_once_no_task_is_left_in_the_stage_its_word_says_whats_due(
    at: str | None, word: str | None, line: str
) -> None:
    """Given a steering with no task left, standing in the requirements, their word awaited; in
    development and tests, what they made in the user's hands; in the inspection, its pass
    awaited; or with its flow ended.
    When what's due is asked.
    Then the stage's hand-over, the user's word on it, the inspection, or the flow's end is due,
    then the line."""
    flow = rn_files.standing_at(at, word)
    assert due(rn_files.flowing([], [flow])) == [line, told(flow)]


def test_a_new_targets_hearing_is_due_while_the_flow_it_left_stays_unended() -> None:
    """Given a steering whose first flow a new target left in development and tests, what it made
    in the user's hands, and whose second holds the hearing alone, its agreement awaited, with no
    task left.
    When what's due is asked.
    Then the hearing is due, then the line that the second flow builds, as the work stands in the
    new target's hearing."""
    left = rn_files.standing_at("development-and-tests", "handed")
    hearing = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([], [left, hearing])) == ["hear", told(hearing)]
