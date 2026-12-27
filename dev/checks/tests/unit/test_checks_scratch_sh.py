from __future__ import annotations

import signal
import subprocess
from pathlib import Path

import pytest
from checks_doubles import REPOSITORY, run


def script_that_ends(by: str) -> list[str]:
    scratch = str(REPOSITORY / "dev/checks/scripts/scratch.sh")
    return ["sh", "-c", f'. "$0"; echo "$scratch"; {by}', scratch]


def test_the_folder_is_gone_once_the_script_ends() -> None:
    """Given a script that takes a scratch folder for what no one keeps
    When it ends
    Then the folder is gone."""
    result = run(script_that_ends('test -d "$scratch"'))
    assert result.returncode == 0
    assert not Path(result.stdout.strip()).exists()


@pytest.mark.parametrize("stop", [signal.SIGINT, signal.SIGTERM, signal.SIGHUP])
def test_the_folder_is_gone_where_a_signal_stops_the_script(stop: signal.Signals) -> None:
    """Given a script that a person or a tool's time limit stops by a signal, which skips the trap
    on exit
    When the signal arrives
    Then the folder is gone, and the script ends by that signal."""
    result = subprocess.run(
        script_that_ends(f"kill -s {stop.name[3:]} $$; sleep 1"),
        check=False,
        capture_output=True,
        text=True,
        timeout=60,
        preexec_fn=lambda: signal.signal(stop, signal.SIG_DFL),
    )
    assert result.returncode == -stop
    assert not Path(result.stdout.strip()).exists()
