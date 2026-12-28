"""dev/checks/scripts/practices.py, not these cases, holds each of rn's best practices to its
schema."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
import rn_files
from fault import Wrong
from practice import judged, judged_by, kinds, read

_FILE = "best-practice.json"


def rns_kinds() -> dict[str, str]:
    return {
        name: os.path.join(rn_files.PRACTICES, name)
        for name in os.listdir(rn_files.PRACTICES)
        if os.path.isfile(os.path.join(rn_files.PRACTICES, name, "best-practice.json"))
    }


def normalized(found: dict[str, str]) -> dict[str, str]:
    """Normalized, so that a closing `/` tells nothing apart."""
    return {kind: os.path.normpath(folder) for kind, folder in found.items()}


def test_kinds_are_rns_best_practices_by_their_folders_names() -> None:
    """Given rn's folder
    When the kinds are asked
    Then each is rn's, by its folder's name"""
    assert normalized(kinds(rn_files.RN)) == normalized(rns_kinds())


def test_kinds_leave_out_a_folder_with_no_best_practice_json(tmp_path: Any) -> None:
    """Given a plugin folder whose best practices hold general, and readme with a template alone
    When the kinds are asked
    Then general alone is a kind"""
    top = os.path.join(str(tmp_path), "domain", "best-practices")
    rn_files.write_json(
        os.path.join(top, "general", "best-practice.json"), rn_files.practice("general")
    )
    os.makedirs(os.path.join(top, "readme"))
    with open(os.path.join(top, "readme", "template.md"), "w", encoding="utf-8") as f:
        f.write("# notes\n")
    assert normalized(kinds(str(tmp_path))) == {"general": os.path.join(top, "general")}


def test_kinds_take_the_repositorys_own_before_rns(tmp_path: Any) -> None:
    """Given a worktree whose .rn/best-practices holds general, and batch, a kind rn hasn't
    When the kinds are asked with the worktree
    Then batch is a kind, and general is the repository's, beside each other kind of rn's"""
    top = os.path.join(str(tmp_path), ".rn", "best-practices")
    for kind in ("general", "batch"):
        rn_files.write_json(os.path.join(top, kind, _FILE), rn_files.practice("general"))
    expected = {**rns_kinds(), "general": os.path.join(top, "general")}
    expected["batch"] = os.path.join(top, "batch")
    assert normalized(kinds(rn_files.RN, str(tmp_path))) == normalized(expected)


def test_read_gives_the_best_practice_json():
    """Given rn's best practice of the kind general
    When its folder is read
    Then it gives its best-practice.json as the JSON holds it"""
    assert read(os.path.join(rn_files.PRACTICES, "general")) == rn_files.practice("general")


def test_read_of_a_folder_with_no_best_practice_is_refused_naming_the_file(tmp_path: Any):
    """Given a folder with no best-practice.json
    When it is read
    Then it raises Wrong naming best-practice.json"""
    with pytest.raises(Wrong, match="best-practice.json"):
        read(str(tmp_path))


def test_read_of_a_best_practice_that_isnt_json_is_refused_naming_the_file(tmp_path: Any):
    """Given a folder whose best-practice.json isn't JSON
    When it is read
    Then it raises Wrong naming best-practice.json"""
    with open(os.path.join(str(tmp_path), "best-practice.json"), "w", encoding="utf-8") as f:
        f.write("{goal")
    with pytest.raises(Wrong, match="best-practice.json"):
        read(str(tmp_path))


def test_judged_gives_the_goal_and_each_condition_without_its_practice():
    """Given rn's best practice of the kind readme, read from JSON
    When what an evaluator judges by is asked
    Then it gives the goal's what and each factor, each condition with its id, about, and what
    alone, in the best practice's order, with no why and no item"""
    given = judged(rn_files.practice("readme"))
    assert given == rn_files.judged_by("readme")
    assert "items" not in json.dumps(given) and '"why"' not in json.dumps(given)


def test_judged_by_one_kind_gives_its_goal_under_its_kind():
    """Given rn's best practice of the kind code, read from JSON
    When what an evaluator judges a Round by is asked
    Then it gives the code's goal, as judged gives it, under code alone"""
    assert judged_by({"code": rn_files.practice("code")}) == {"code": rn_files.judged_by("code")}


def test_judged_by_several_kinds_gives_each_goal_under_its_own_kind():
    """Given rn's best practices of the kinds software-design and test-design, read from JSON,
    each numbering its conditions from N1
    When what an evaluator judges a Round by is asked
    Then it gives each kind's goal, as judged gives it, under its kind, in the order given, so
    that each N1 stays apart"""
    practices = {kind: rn_files.practice(kind) for kind in ("software-design", "test-design")}
    assert list(judged_by(practices).items()) == [
        ("software-design", rn_files.judged_by("software-design")),
        ("test-design", rn_files.judged_by("test-design")),
    ]


def test_judged_gives_what_the_users_are_at_a_loss_with_and_the_trial() -> None:
    """Given a best practice that says what its users are at a loss with and how a use of it is
    tried.
    When what an evaluator judges by is asked.
    Then it gives both beside the goal's what, and no why and no item."""
    of_the_use = {"at_a_loss": "They can't find the total.", "trial": "Print one invoice."}
    given = judged({**rn_files.practice("readme"), **of_the_use})
    assert given == {**rn_files.judged_by("readme"), **of_the_use}
