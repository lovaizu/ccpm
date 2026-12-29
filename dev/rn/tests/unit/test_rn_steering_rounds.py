from __future__ import annotations

import os
from typing import Any

import pytest
import rn_files
from fault import Wrong
from place import WorkPlace
from steering.rounds import entries, evaluated, faults, folder_of, given


def test_a_task_with_no_folder_has_no_entry(tmp_path: Any) -> None:
    """Given a folder of a task's Rounds that doesn't exist.
    When its entries are read.
    Then there are none."""
    assert entries(str(tmp_path / "none"), rn_files.SCHEMAS) == []


def test_each_entry_comes_in_the_order_made_with_its_results(tmp_path: Any) -> None:
    """Given a task's folder with 10-content holding a generator's result, 02-content holding
    none, 03-fix, and a file that names no entry.
    When its entries are read.
    Then 02-content, 03-fix, and 10-content come in that order, each with the results it holds."""
    root = str(tmp_path)
    rn_files.write_json(os.path.join(root, "10-content", "generator.json"), rn_files.MADE)
    os.makedirs(os.path.join(root, "02-content"))
    os.makedirs(os.path.join(root, "03-fix"))
    rn_files.write_json(os.path.join(root, "notes.json"), {})
    found = [(each.sort, each.number, each.results) for each in entries(root, rn_files.SCHEMAS)]
    assert found == [
        ("content", 2, {}),
        ("fix", 3, {}),
        ("content", 10, {"generator": rn_files.MADE}),
    ]


def test_a_result_out_of_its_schema_is_refused(tmp_path: Any) -> None:
    """Given a Round whose generator's result has a word its schema doesn't take.
    When its entries are read.
    Then Wrong names the generator's result."""
    rn_files.write_json(
        os.path.join(str(tmp_path), "01-content", "generator.json"), {"result": "x"}
    )
    with pytest.raises(Wrong, match="the generator's result"):
        entries(str(tmp_path), rn_files.SCHEMAS)


def test_each_result_of_the_work_out_of_its_schema_is_named(tmp_path: Any) -> None:
    """Given the work whose task 001 holds a generator's result made and task 002 one out of its
    schema.
    When the work's faults are asked.
    Then the one of task 002 alone is named."""
    work = WorkPlace(str(tmp_path), "20261126-invoice-from-statement")
    rn_files.write_json(
        os.path.join(folder_of(work, "001"), "01-content", "generator.json"), rn_files.MADE
    )
    bad = os.path.join(folder_of(work, "002"), "01-content", "generator.json")
    rn_files.write_json(bad, {"result": "x"})
    found = faults(work, rn_files.SCHEMAS)
    assert (len(found), bad in found[0]) == (1, True)


def test_the_evaluators_result_is_the_later_in_a_refactorings_round(tmp_path: Any) -> None:
    """Given a task's folder with 01-refactor holding the refactorer's and the evaluator's
    results.
    When the roles whose results it holds are asked.
    Then they're the refactorer, then the evaluator, the order in which they gave them."""
    folder = os.path.join(str(tmp_path), "01-refactor")
    rn_files.write_json(os.path.join(folder, "evaluator.json"), rn_files.GOOD)
    rn_files.write_json(os.path.join(folder, "refactorer.json"), rn_files.MADE)
    assert given(folder) == ["refactorer", "evaluator"]


def test_a_refactorings_evaluated_round_counts_toward_the_limit(tmp_path: Any) -> None:
    """Given a task with an evaluator's result in 01-content, in 02-refactor, and in 03-fix.
    When its evaluated Rounds are counted.
    Then there are two."""
    work = WorkPlace(str(tmp_path), "20261126-invoice-from-statement")
    for name in ("01-content", "02-refactor"):
        rn_files.write_json(
            os.path.join(folder_of(work, "001"), name, "evaluator.json"), rn_files.GOOD
        )
    rn_files.write_json(
        os.path.join(folder_of(work, "001"), "03-fix", "evaluator.json"), rn_files.GOOD
    )
    assert evaluated(work, "001") == 2


PLAYED = {"result": "played", "experience": ["I printed it."], "hypotheses": []}


def test_a_play_comes_before_the_evaluation_that_tests_it(tmp_path: Any) -> None:
    """Given a Round holding evaluator.json, play.json, and generator.json.
    When the records that it holds are asked.
    Then they're the generator's, the play, then the evaluator's."""
    folder = os.path.join(str(tmp_path), "01-content")
    rn_files.write_json(os.path.join(folder, "evaluator.json"), rn_files.GOOD)
    rn_files.write_json(os.path.join(folder, "play.json"), PLAYED)
    rn_files.write_json(os.path.join(folder, "generator.json"), rn_files.MADE)
    assert given(folder) == ["generator", "play", "evaluator"]


def test_a_round_played_and_tested_counts_once_toward_the_limit(tmp_path: Any) -> None:
    """Given a task whose 01-content holds a play and an evaluator's result, and whose 02-content
    holds a play alone.
    When its evaluated Rounds are counted.
    Then there are two."""
    work = WorkPlace(str(tmp_path), "20261126-invoice-from-statement")
    first = os.path.join(folder_of(work, "001"), "01-content")
    rn_files.write_json(os.path.join(first, "play.json"), PLAYED)
    rn_files.write_json(os.path.join(first, "evaluator.json"), rn_files.GOOD)
    rn_files.write_json(os.path.join(folder_of(work, "001"), "02-content", "play.json"), PLAYED)
    assert evaluated(work, "001") == 2


def test_a_mend_comes_before_the_evaluation_that_tests_it(tmp_path: Any) -> None:
    """Given a Fix holding evaluator.json and fixer.json.
    When the records that it holds are asked.
    Then they're the fixer's, then the evaluator's."""
    folder = os.path.join(str(tmp_path), "01-fix")
    rn_files.write_json(os.path.join(folder, "evaluator.json"), rn_files.GOOD)
    rn_files.write_json(os.path.join(folder, "fixer.json"), rn_files.MADE)
    assert given(folder) == ["fixer", "evaluator"]
