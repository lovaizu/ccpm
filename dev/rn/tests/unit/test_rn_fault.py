from __future__ import annotations

import pytest
from fault import Answer, CantRun, Missing, Wrong, answered, end


@pytest.mark.parametrize(
    ("fault", "code"),
    [(Wrong, 1), (Missing, 1), (CantRun, 2)],
    ids=[
        "wrong-input-that-its-runner-can-mend",
        "missing-outside-the-work-that-the-user-can-clear",
        "cant-run-so-that-nothing-undone-is-claimed",
    ],
)
def test_answered_gives_each_faults_exit_code_with_what_it_says(fault: type, code: int) -> None:
    """Given a call that raises a fault.
    When it's answered for a script.
    Then it gives the fault's exit code, with the script's name and what the fault says, so that
    whoever ran it knows who can clear it."""

    def call() -> Answer:
        raise fault("git can't clone")

    assert answered("repository", call) == (code, "", "repository: git can't clone\n")


def test_end_exits_with_the_code_printing_each_stream(capsys: pytest.CaptureFixture[str]):
    """Given what a command's main gave: the exit code 1, a line on stdout, and one on stderr
    When the command ends with it
    Then it raises SystemExit with the code, having written stdout and stderr as given"""
    with pytest.raises(SystemExit) as raised:
        end(lambda: (1, "a line\n", "another line\n"))
    assert raised.value.code == 1
    assert capsys.readouterr() == ("a line\n", "another line\n")


def test_end_of_a_main_that_raises_an_unexpected_error_exits_2_with_its_traceback(
    capsys: pytest.CaptureFixture[str],
):
    """Given a command's main that raises an error that no fault names, a KeyError
    When the command ends with it
    Then it raises SystemExit with 2, as a role reads 2 as a check that couldn't check, mends
    only a fault of its input, and would gain nothing by a rerun, having
    written nothing on stdout and the error's traceback on stderr"""

    def main() -> Answer:
        raise KeyError("cut")

    with pytest.raises(SystemExit) as raised:
        end(main)
    assert raised.value.code == 2
    printed, said = capsys.readouterr()
    assert printed == ""
    assert said.startswith("Traceback (most recent call last):\n")
    assert said.endswith("KeyError: 'cut'\n")
