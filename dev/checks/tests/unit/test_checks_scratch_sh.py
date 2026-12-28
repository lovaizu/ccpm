from __future__ import annotations

import signal
import subprocess
from pathlib import Path

import pytest

REPOSITORY = Path(__file__).resolve().parents[4]


def heed_the_signal_even_where_the_test_runner_ignores_it(number: signal.Signals):
    return lambda: signal.signal(number, signal.SIG_DFL)


@pytest.mark.parametrize(
    "stop", [signal.SIGINT, signal.SIGTERM, signal.SIGHUP], ids=lambda s: s.name
)
def test_a_script_that_a_signal_stops_leaves_no_scratch_folder(stop: signal.Signals) -> None:
    """Given a script with a scratch folder
    When a signal stops it, as when a person stops a push or a tool times it out
    Then the folder is gone, and the script ends by that signal."""
    script = f'. dev/checks/scripts/scratch.sh; echo "$scratch"; kill -s {stop.name[3:]} $$; :'
    done = subprocess.run(
        ["sh", "-c", script],
        cwd=REPOSITORY,
        preexec_fn=heed_the_signal_even_where_the_test_runner_ignores_it(stop),
        check=False,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert done.returncode == -stop
    assert not Path(done.stdout.strip()).exists()
