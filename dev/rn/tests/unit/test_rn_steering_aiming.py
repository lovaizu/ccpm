from __future__ import annotations

from typing import Any

import rn_files
from steering.aiming import taken_in


def test_a_first_aim_makes_the_steering_with_its_flow_at_the_inception() -> None:
    """Given the work with no steering and no closed task, and the aim that the inception gives as
    it starts: no tree, no task, no decision, and its flow with the language alone.
    When the aim is taken in.
    Then the steering holds no task and no decision, and its flow of the inception alone, its
    agreement awaited, the work standing in it, with that language, its version for the command to
    mark, and the steering holds no task."""
    aim = {"decisions": [], "flow": rn_files.told_flow(language="en")}
    made = taken_in(None, aim)
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")
    want = {"tasks": [], "decisions": [], "flow": flow}
    assert made == want


CHANGED = {
    **rn_files.PURPOSE,
    "why": "The accountants wait each month's end, and print in a language that isn't theirs.",
}


def test_the_aim_the_user_agreed_to_gives_the_purpose() -> None:
    """Given a steering at its inception with no purpose and no design, and the aim that the
    user agreed to, with the purpose and intent, and the flow they chose.
    When the aim is taken in.
    Then the steering holds the purpose and intent as given, beside the tree, the tasks, the
    decisions, and the chosen flow, and the new purpose waits for the architect, the rest for the
    decomposer."""
    held = rn_files.flowing(
        [], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"), with_ost=False
    )
    del held["design"]
    aim = {**rn_files.agreed(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, aim)
    want = {
        "ost": rn_files.ost(),
        "untold": True,
        "purpose": rn_files.PURPOSE,
        "tasks": [],
        "decisions": [rn_files.DECISION],
        "flow": rn_files.held_flow(
            [{"phase": "inception", "word": "given"}, *rn_files.HELD_AWAITING_PASS[1:]], "inception"
        ),
        "redesign": {"facts": ["an aim changed the purpose"]},
        "facts": ["an aim changed the tree, the flow's phases"],
    }
    assert made == want


def test_an_aim_with_no_purpose_keeps_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and a later aim with none, as at each
    role's result.
    When the aim is taken in.
    Then the steering holds the purpose and intent as held, as only the user's word changes
    them."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, rn_files.aim())
    want = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    del want["rn"]
    assert made == want


def test_an_aim_with_the_purpose_changed_replaces_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and an aim with the intent changed, as the
    user agreed once their words changed what the work is for.
    When the aim is taken in.
    Then the steering holds the purpose and intent as the aim gives them, and the change waits for
    the architect, none for the decomposer."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, {**rn_files.aim(), "purpose": CHANGED})
    changed = {
        "purpose": CHANGED,
        "untold": True,
        "redesign": {"facts": ["an aim changed the purpose"]},
    }
    want = {**rn_files.steering(), **changed}
    del want["rn"]
    assert made == want


def test_an_aim_leaves_the_tasks_and_what_waits_on_a_design_or_plan_as_they_stand() -> None:
    """Given a steering with tasks, a fact that waits, one a decomposer was started with, one
    that waits for a design, and what the last plan says ends the work.
    When an aim that changes the decisions and the language alone is taken in.
    Then the steering holds each of them as it stood."""
    planning = {
        "end": rn_files.PLAN_END,
        "facts": ["a"],
        "asked": ["b"],
        "redesign": {"facts": ["c"]},
    }
    held: dict[str, Any] = {**rn_files.steering(), **planning}
    del held["rn"]
    aim = {**rn_files.aim(), "decisions": [], "flow": rn_files.told_flow(language="en")}
    want = {**held, "decisions": [], "flow": {**held["flow"], "language": "en"}}
    assert taken_in(held, aim) == want
