from __future__ import annotations

import os
from typing import Any

import pytest
import rn_files
from building import NOT_BUILT
from fault import Wrong
from place import WorkPlace
from steering.lasting import open_for, removed_at_end

NAME = "20261126-invoice-from-statement"
EARLIER = "20261102-statement-import"
ENTRIES = {"entries": [{"kind": "said", "words": "請求書は月末に一度だけ。"}]}


def kept_at(worktree: str, name: str) -> WorkPlace:
    """The work with its steering, a closed task, a task's Round, and a journal."""
    work = WorkPlace(worktree, name)
    rn_files.write_json(work.steering, rn_files.flowing([], rn_files.standing_at(None)))
    rn_files.write_json(work.closed, {"tasks": []})
    rn_files.write_json(os.path.join(work.tasks, "001", "01-fix", "fixer.json"), {"result": "made"})
    rn_files.write_json(os.path.join(work.folder, "journal.json"), ENTRIES)
    return work


def files_under(folder: str) -> list[str]:
    return sorted(
        os.path.relpath(os.path.join(root, name), folder)
        for root, _, names in os.walk(folder)
        for name in names
    )


@NOT_BUILT
@pytest.mark.parametrize(
    "flow",
    [
        rn_files.held_flow(rn_files.HEARING, "hearing"),
        rn_files.standing_at("development-and-tests", "handed"),
        rn_files.standing_at("inspection", "given"),
    ],
    ids=["a-hearing-open", "the-users-try", "the-inspections-pass-with-a-mend-left"],
)
def test_an_entry_is_taken_while_the_flow_has_not_ended(flow: dict[str, Any]) -> None:
    """Given a flow standing in its hearing, in the user's try, or in the inspection passed with a
    mend left.
    When an entry is asked for.
    Then nothing is refused."""
    assert open_for(flow) is None


@NOT_BUILT
def test_an_entry_is_refused_once_the_flow_has_ended() -> None:
    """Given a flow that has ended.
    When an entry is asked for.
    Then Wrong is raised saying to open the new target's hearing first, as the journal is gone
    from the tree that the merge brings."""
    with pytest.raises(Wrong, match="open the new target's hearing first"):
        open_for(rn_files.standing_at(None))


@NOT_BUILT
def test_the_journal_goes_as_the_flow_ends_and_each_other_record_stays(tmp_path: Any) -> None:
    """Given a worktree holding the work and an earlier work, each with its steering, closed
    tasks, a task's Round, and a journal.
    When the work's flow has ended.
    Then the work's journal is gone, and each other file of the work and of the earlier work
    stays."""
    work = kept_at(str(tmp_path), NAME)
    earlier = kept_at(str(tmp_path), EARLIER)
    removed_at_end(work, rn_files.standing_at(None))
    assert (files_under(work.folder), files_under(earlier.folder)) == (
        ["closed.json", "steering.json", os.path.join("tasks", "001", "01-fix", "fixer.json")],
        [
            "closed.json",
            "journal.json",
            "steering.json",
            os.path.join("tasks", "001", "01-fix", "fixer.json"),
        ],
    )


@NOT_BUILT
def test_a_flow_that_ends_with_no_journal_leaves_the_work_as_it_was(tmp_path: Any) -> None:
    """Given the work with no journal, as no entry came since a new target's hearing opened.
    When the work's flow has ended.
    Then nothing is refused, and each file of the work stays."""
    work = kept_at(str(tmp_path), NAME)
    os.remove(os.path.join(work.folder, "journal.json"))
    before = files_under(work.folder)
    assert (removed_at_end(work, rn_files.standing_at(None)), files_under(work.folder)) == (
        None,
        before,
    )


@NOT_BUILT
@pytest.mark.parametrize(
    "flow",
    [rn_files.standing_at("inspection", "given"), rn_files.held_flow(rn_files.HEARING, "hearing")],
    ids=["the-inspections-pass-with-a-mend-left", "a-new-targets-hearing"],
)
def test_the_journal_stays_while_the_flow_goes_on(tmp_path: Any, flow: dict[str, Any]) -> None:
    """Given the work with a journal, its flow passed by the inspection with a mend left, or a new
    target's hearing open.
    When the journal's end is asked for.
    Then the journal stays as it was."""
    work = kept_at(str(tmp_path), NAME)
    removed_at_end(work, flow)
    assert "journal.json" in files_under(work.folder)
