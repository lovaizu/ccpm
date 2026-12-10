"""The unit cases of repository/trial.py, the folder of the people's starting state in which an
evaluator tries a deliverable: where it lies by its Round, a folder outside the work's Rounds
refused, the work's worktree as it stands cloned there without rn's folder or what git ignores, a
file renamed or deleted in the index left out by its old name, one left there made anew, the
repository's best practices kept as the worktree holds them while the rest of rn's folder goes, the
trial of one Round removed, and git that can't clone."""

from __future__ import annotations

import os
from collections.abc import Mapping, Sequence
from typing import Any

import pytest
import rn_files
from fault import CantRun, Wrong
from host import Ran, run
from place import WorkPlace
from repo_files import git, write_files
from repository.trial import folder, removed, starting_state

NAME = "20261126-invoice-from-statement"
PRACTICE = ".rn/best-practices/invoice/best-practice.json"
TEMPLATE = ".rn/best-practices/invoice/template.md"


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    repo = rn_files.repository(str(tmp_path / "accounting"))
    held = WorkPlace(rn_files.worktree_of(repo, str(tmp_path / "invoices"), "invoices"), NAME)
    rn_files.committed_steering(held.worktree, NAME, rn_files.steering())
    write_files(held.worktree, {rn_files.COMMAND: "print('invoice')\n"})
    write_files(held.worktree, {"note.md": "old\n", ".gitignore": "*.log\n"})
    git(held.worktree, "add", "-A")
    git(held.worktree, "commit", "-q", "-m", "the command")
    write_files(
        held.worktree, {"draft.md": "not yet\n", "README.md": "# Invoices\n", "run.log": "x\n"}
    )
    os.remove(os.path.join(held.worktree, "note.md"))
    return held


def round_of(work: WorkPlace) -> str:
    return os.path.join(work.tasks, rn_files.COMMAND_ID, "01-content")


def committed_practice(work: WorkPlace) -> None:
    """Commits a best practice of invoices that the repository keeps for its later work."""
    write_files(work.worktree, {PRACTICE: '{"goal": {}}\n', TEMPLATE: "# Invoice\n"})
    git(work.worktree, "add", PRACTICE, TEMPLATE)
    git(work.worktree, "commit", "-q", "-m", "the best practice of invoices")


def files_under(folder: str) -> dict[str, str]:
    """Each file under the folder by its path there, with its text."""
    held = {}
    for top, _, names in os.walk(folder):
        for name in names:
            with open(os.path.join(top, name), encoding="utf-8") as f:
                held[os.path.relpath(os.path.join(top, name), folder)] = f.read()
    return held


def test_the_folder_lies_in_the_temporary_folder_by_its_round(made: WorkPlace, temp: str) -> None:
    """Given a Round of the command.
    When its folder is asked.
    Then it lies in the system's temporary folder, named by the work and the Round."""
    expected = os.path.join(temp, f"rn-trial-{NAME}", f"{rn_files.COMMAND_ID}-01-content") + os.sep
    assert folder(made, round_of(made)) == expected


@pytest.mark.parametrize("where", ["", "../steering.json"])
def test_a_folder_outside_the_tasks_of_the_work_is_refused(made: WorkPlace, where: str) -> None:
    """Given the tasks' folder itself, or a path out of it.
    When its trial folder is asked.
    Then Wrong is raised, naming it."""
    with pytest.raises(Wrong, match="isn't a Round's folder"):
        folder(made, os.path.join(made.tasks, where))


def test_the_starting_state_holds_the_worktree_as_it_stands_without_rns_folder(
    made: WorkPlace,
) -> None:
    """Given a folder of the Round left there from before, holding a stray file.
    When the starting state is made.
    Then it holds a git clone of the worktree with the draft, the README as changed, and the
    command, and neither rn's folder, the note deleted, the log git ignores, nor the stray file."""
    stale = folder(made, round_of(made))
    write_files(stale, {"stray.txt": "old\n"})
    made_at = starting_state(made, round_of(made), run)
    assert sorted(os.listdir(made_at)) == [".git", ".gitignore", "README.md", "draft.md", "invoice"]
    with open(os.path.join(made_at, "README.md"), encoding="utf-8") as f:
        assert f.read() == "# Invoices\n"
    with open(os.path.join(made_at, rn_files.COMMAND), encoding="utf-8") as f:
        assert f.read() == "print('invoice')\n"


def test_a_file_renamed_or_deleted_in_the_index_is_gone_by_its_old_name(made: WorkPlace) -> None:
    """Given the command renamed by `git mv`, and the ignore list removed by `git rm`, neither
    committed.
    When the starting state is made.
    Then it holds the command by its new name alone, and no ignore list, as the worktree holds."""
    git(made.worktree, "mv", rn_files.COMMAND, "invoice/print.py")
    git(made.worktree, "rm", "-q", ".gitignore")
    made_at = starting_state(made, round_of(made), run)
    assert sorted(os.listdir(os.path.join(made_at, "invoice"))) == ["print.py"]
    assert not os.path.exists(os.path.join(made_at, ".gitignore"))


def test_the_starting_state_keeps_the_best_practices_as_committed(made: WorkPlace) -> None:
    """Given a best practice of invoices committed at .rn/best-practices/invoice/.
    When the starting state is made.
    Then its best practices' folder holds the best practice's two files as committed."""
    committed_practice(made)
    made_at = starting_state(made, round_of(made), run)
    assert files_under(os.path.join(made_at, ".rn", "best-practices")) == {
        "invoice/best-practice.json": '{"goal": {}}\n',
        "invoice/template.md": "# Invoice\n",
    }


def test_the_starting_state_keeps_the_best_practices_changes_not_yet_committed(
    made: WorkPlace,
) -> None:
    """Given a best practice of invoices committed, its template since changed, and a best practice
    of receipts new, neither committed.
    When the starting state is made.
    Then its best practices' folder holds the template as changed, the best practice of invoices,
    and the new one of receipts."""
    committed_practice(made)
    write_files(
        made.worktree,
        {
            TEMPLATE: "# Invoice\n\n## Lines\n",
            ".rn/best-practices/receipt/template.md": "# Receipt\n",
        },
    )
    made_at = starting_state(made, round_of(made), run)
    assert files_under(os.path.join(made_at, ".rn", "best-practices")) == {
        "invoice/best-practice.json": '{"goal": {}}\n',
        "invoice/template.md": "# Invoice\n\n## Lines\n",
        "receipt/template.md": "# Receipt\n",
    }


def test_the_starting_state_holds_nothing_of_rns_folder_but_the_best_practices(
    made: WorkPlace,
) -> None:
    """Given a best practice committed, the work's steering committed, a record of its Round and
    another work's steering not yet committed, and a file of rn's folder outside any work.
    When the starting state is made.
    Then rn's folder there holds the best practices' folder alone."""
    committed_practice(made)
    write_files(
        made.worktree,
        {
            os.path.join(round_of(made), "generator.json"): '{"result": "made"}\n',
            ".rn/20261127-receipt-from-statement/steering.json": "{}\n",
            ".rn/notes.md": "a note\n",
        },
    )
    made_at = starting_state(made, round_of(made), run)
    assert os.listdir(os.path.join(made_at, ".rn")) == ["best-practices"]


def test_the_rounds_trial_is_removed_and_another_rounds_stays(made: WorkPlace) -> None:
    """Given the trial of the command's Round made, and a trial of the guide's Round.
    When the command's Round's trial is removed.
    Then the command's Round's folder is gone, and the guide's stays as it was."""
    starting_state(made, round_of(made), run)
    guide = os.path.join(made.tasks, rn_files.GUIDE_ID, "01-content")
    write_files(folder(made, guide), {"kept.txt": "kept\n"})
    removed(made, round_of(made))
    assert not os.path.exists(folder(made, round_of(made)))
    assert files_under(folder(made, guide)) == {"kept.txt": "kept\n"}


def test_the_last_trial_removed_takes_the_works_trials_and_no_others(
    made: WorkPlace, temp: str
) -> None:
    """Given the work's one trial made, and another work's whose name starts with the work's.
    When the work's trial is removed.
    Then the work's folder of trials is gone, and the other's stays."""
    starting_state(made, round_of(made), run)
    other = WorkPlace(made.worktree, f"{NAME}-2")
    write_files(folder(other, round_of(other)), {"kept.txt": "kept\n"})
    removed(made, round_of(made))
    assert os.listdir(temp) == [f"rn-trial-{NAME}-2"]
    assert files_under(folder(other, round_of(other))) == {"kept.txt": "kept\n"}


def test_a_round_with_no_trial_removes_nothing(made: WorkPlace, temp: str) -> None:
    """Given no trial of the work made.
    When the command's Round's trial is removed.
    Then the temporary folder stays empty."""
    removed(made, round_of(made))
    assert os.listdir(temp) == []


def test_git_that_cant_clone_cant_run(made: WorkPlace) -> None:
    """Given git that can't clone.
    When the starting state is made.
    Then CantRun is raised, naming the folder."""

    def refusing(argv: Sequence[str], cwd: str, env: Mapping[str, str] | None = None) -> Ran:
        return Ran(128, "", "fatal: no room\n") if argv[1] == "clone" else run(argv, cwd, env)

    with pytest.raises(CantRun, match="can't clone the work's worktree into"):
        starting_state(made, round_of(made), refusing)
