from __future__ import annotations

import os
import re

import pytest
import rn_files
from steering import where
from steering.due import due

ARCHITECTURE = {**rn_files.ARCHITECTURE, "next": "generator"}
DESIGN = {**rn_files.DESIGN, "next": "generator"}


def test_the_hearing_is_due_while_it_waits_on_the_users_agreement() -> None:
    """Given a steering with no tree, whose flow holds the hearing alone, its agreement awaited.
    When what's due is asked.
    Then the hearing is due, then the line for the user that the flow builds."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([], flow, with_ost=False)) == ["hear", where.line(flow)]


def test_the_first_task_of_the_stage_where_the_work_stands_is_due_to_make() -> None:
    """Given a steering standing in the requirements, holding the design's task, then the
    requirements' task.
    When what's due is asked.
    Then the requirements' task is due to make, by its id, with its kind and its generator, as
    the design's waits on its stage, then the line."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([DESIGN, ARCHITECTURE], flow)
    assert due(held) == ["make\t002\tarchitecture\tgenerator", where.line(flow)]


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering in development and tests whose command waits on the orchestrator's
    weighing.
    When what's due is asked.
    Then the command is due to its weighing, then the line."""
    held = rn_files.steering()
    held["tasks"][0]["next"] = "orchestrator"
    line = f"make\t{rn_files.COMMAND_ID}\tcode\torchestrator"
    assert due(held) == [line, where.line(held["flow"])]


@pytest.mark.parametrize(
    ("at", "word", "line"),
    [
        ("requirements", "awaited", "hand-over\trequirements"),
        ("uat", "awaited", "hand-over\tuat"),
        ("uat", "handed", "waiting\tuat"),
        ("inspection", "awaited", "inspect"),
        (None, None, "ended"),
    ],
    ids=["hand-over", "uat-hand-over", "waiting", "inspect", "ended"],
)
def test_once_no_task_is_left_in_the_stage_its_word_says_whats_due(
    at: str | None, word: str | None, line: str
) -> None:
    """Given a steering with no task left, standing in the requirements, their word awaited; in
    the UAT, its word awaited or what it tried in the user's hands; in the inspection, its pass
    awaited; or with its flow ended.
    When what's due is asked.
    Then the stage's hand-over, the user's word on it, the inspection, or the flow's end is due,
    then the line."""
    flow = rn_files.standing_at(at, word)
    assert due(rn_files.flowing([], flow)) == [line, where.line(flow)]


@pytest.mark.parametrize(
    "held",
    [
        rn_files.flowing([], rn_files.held_flow(rn_files.HEARING, "hearing"), with_ost=False),
        rn_files.steering(),
        rn_files.flowing([], rn_files.standing_at("uat", "awaited")),
        rn_files.flowing([], rn_files.standing_at("uat", "handed")),
        rn_files.flowing([], rn_files.standing_at("inspection", "awaited")),
        rn_files.flowing([], rn_files.standing_at(None)),
    ],
    ids=["hear", "make", "hand-over", "waiting", "inspect", "ended"],
)
def test_each_line_of_whats_due_has_its_form_in_the_orchestrators_part(
    held: dict[str, object],
) -> None:
    """Given a steering where each kind of line is due.
    When what's due is asked.
    Then the orchestrator's part lists a form that starts with the line's first word and has a
    place for each of its other fields, as the orchestrator's steps are built to these forms."""
    word, *fields = due(held)[0].split("\t")
    with open(os.path.join(rn_files.RN, "domain", "orchestrator.md"), encoding="utf-8") as f:
        forms = re.findall(rf"^- `{word}((?: <[a-z]+>)*)`", f.read(), re.MULTILINE)
    assert [form.count("<") for form in forms] == [len(fields)]
