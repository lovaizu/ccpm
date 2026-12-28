from __future__ import annotations

import fcntl
import os
import signal
import subprocess
import time
from datetime import datetime, timedelta
from datetime import time as clock_time
from typing import Any

import pytest
from claude import claude_double
from conftest import (
    PLUGIN,
    START,
    TOOLS,
    VirtualClock,
    add_to_queue_without_a_runner,
    cwds,
    first_line,
    folders,
    log_of,
    state_of,
)
from overnight import command, queue, record, runner

OVERNIGHT = os.path.join(PLUGIN, "bin", "overnight")
PROMPT = "Move the tests in tests/unittest_old/ to pytest"
API = "Add type hints to src/, run mypy until it passes"
_FAR_PAST_ONE_RUN_SECONDS = 30


def test_version_names_the_plugin_and_its_version() -> None:
    """Given overnight 0.1.0, installed
    When the user runs `overnight --version`
    Then it prints `overnight 0.1.0` and exits 0."""
    ran = subprocess.run([OVERNIGHT, "--version"], capture_output=True, text=True, check=False)

    assert (ran.returncode, ran.stdout, ran.stderr) == (0, "overnight 0.1.0\n", "")


def test_help_says_a_prompt_adds_a_work_and_none_resumes_a_stopped_queue() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists the prompt as what adds a work, and says that with none, overnight resumes a
    stopped queue."""
    assert (
        "prompt what the work is, as you would ask Claude, which overnight adds to its queue; with"
        " no prompt, overnight resumes a stopped queue" in help_text_free_of_terminal_wrapping()
    )


def test_help_says_the_queues_works_run_up_to_its_count_at_once() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it says that the queue's works run up to its count at once, each retried after a stop."""
    assert (
        "Adds a work to overnight's queue, whose works run through `claude -p` apart from Claude"
        " Code, up to the queue's count at once, each retried in the same conversation after the"
        " usage limit or an error stops it." in help_text_free_of_terminal_wrapping()
    )


def test_help_says_dir_defaults_to_the_folder_overnight_is_started_in() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists `--dir`, whose default is the folder that overnight is started in."""
    assert (
        "--dir DIR the folder the work runs in (default: the folder overnight is started in)"
        in help_text_free_of_terminal_wrapping()
    )


def test_help_says_allowed_tools_is_required() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists `--allowed-tools` as required with a prompt."""
    assert (
        "--allowed-tools TOOLS the tools that Claude may use for the work, as `claude"
        ' --allowed-tools` takes them, such as "Read,Edit,Bash(pytest:*)" (required with a'
        " prompt)" in help_text_free_of_terminal_wrapping()
    )


def test_help_says_retries_defaults_to_14() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists `--retries`, whose default is 14."""
    assert (
        "--retries COUNT how many times a stopped work is retried (default: 14)"
        in help_text_free_of_terminal_wrapping()
    )


def test_help_says_at_starts_a_work_at_a_time_and_defaults_to_its_turn() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists `--at`, the time the work starts at in the computer's local time, whose default
    is as soon as the work's turn comes."""
    assert (
        "--at HH:MM the time the work starts at, in the computer's local time, the next time the"
        " clock reads it, so that a time already past today means that time tomorrow (default: as"
        " soon as its turn comes)" in help_text_free_of_terminal_wrapping()
    )


def test_help_says_jobs_is_kept_for_the_works_after_it_and_defaults_to_3() -> None:
    """Given overnight, installed
    When the user runs `overnight --help`
    Then it lists `--jobs`, how many works the queue runs at once, kept for the works after it,
    never two in the same folder, whose default is 3."""
    assert (
        "--jobs COUNT how many works the queue runs at once, which it keeps for the works after"
        " it, given with a work or with no prompt, while works in the same folder run one after"
        " another (default: 3, or the count given before)" in help_text_free_of_terminal_wrapping()
    )


def test_at_a_time_later_today_starts_today() -> None:
    """Given the clock at 23:00:12 on 28 November
    When a work is given `--at 23:30`
    Then it starts at 23:30 on 28 November."""
    assert command.starts_at(clock_time(23, 30), START) == datetime(2026, 11, 28, 23, 30)


def test_at_a_time_already_past_today_starts_tomorrow() -> None:
    """Given the clock at 23:00:12 on 28 November
    When a work is given `--at 01:00`
    Then it starts at 01:00 on 29 November, that night."""
    assert command.starts_at(clock_time(1, 0), START) == datetime(2026, 11, 29, 1, 0)


def test_at_the_minute_that_the_clock_reads_starts_at_once() -> None:
    """Given the clock at 23:00:12 on 28 November
    When a work is given `--at 23:00`
    Then it starts at 23:00 on 28 November, a time that has come, as the clock reads it now."""
    assert command.starts_at(clock_time(23, 0), START) == datetime(2026, 11, 28, 23, 0)


def test_at_the_minute_before_the_clock_reads_starts_tomorrow() -> None:
    """Given the clock at 23:00:12 on 28 November
    When a work is given `--at 22:59`
    Then it starts at 22:59 on 29 November."""
    assert command.starts_at(clock_time(22, 59), START) == datetime(2026, 11, 29, 22, 59)


def test_a_work_given_at_says_when_it_starts_and_starts_then(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner that waits for the start time of a work set to start in three hours
    When the user adds a second work by overnight with `--at` two hours from now
    Then overnight prints that the second work waits to start at that time and date, and the
    second runs at that time, before the first."""
    double.answer(claude_double.DONE, claude_double.DONE)
    clock = VirtualClock()
    clock.time = datetime.now()
    in_two_hours = clock.time + timedelta(hours=2)
    at = in_two_hours.strftime("%H:%M")
    when = f"{at} on {in_two_hours:%B} {in_two_hours.day}"
    add_to_queue_without_a_runner(work_dir, PROMPT, 7, clock.time + timedelta(hours=3))
    added: list[subprocess.CompletedProcess[str]] = []

    def add_once() -> None:
        if not added:
            added.append(overnight("--dir", api_dir, "--allowed-tools", TOOLS, "--at", at, API))

    clock.during_sleep = add_once

    runner.run(clock.of_work())

    api = record_dir_of(added[0])
    assert (
        added[0].stdout,
        cwds(double),
        first_line(api),
    ) == (
        (
            f"overnight: work {os.path.basename(api)} waits to start at {when}, to run in"
            f" {api_dir}\n"
            f"overnight: state and log in {api}/\n"
        ),
        [api_dir, work_dir],
        f"{at} run 1 started",
    )


def test_a_work_added_while_the_works_before_wait_for_their_start_time_starts(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner that waits for the start time, in five hours, of the one work in the queue
    When the user adds a second work by overnight with no `--at`
    Then overnight prints that the second work started, and it runs before the first."""
    double.answer(claude_double.DONE, claude_double.DONE)
    clock = VirtualClock()
    clock.time = datetime.now()
    add_to_queue_without_a_runner(work_dir, PROMPT, 7, clock.time + timedelta(hours=5))
    added: list[subprocess.CompletedProcess[str]] = []

    def add_once() -> None:
        if not added:
            added.append(overnight("--dir", api_dir, "--allowed-tools", TOOLS, API))

    clock.during_sleep = add_once

    runner.run(clock.of_work())

    assert (added[0].stdout.splitlines()[0], cwds(double)) == (
        f"overnight: work {os.path.basename(record_dir_of(added[0]))} started in {api_dir}",
        [api_dir, work_dir],
    )


def test_start_prints_the_work_and_the_folder_of_its_state_and_log(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a work to run in a folder
    When the user starts it by `overnight --dir`
    Then overnight prints the work's ID and folder, and the folder of its state and log, and exits
    0."""
    double.answer(claude_double.DONE)

    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)

    record_dir = the_record_dir(home)
    assert (ran.returncode, ran.stdout, ran.stderr) == (
        0,
        (
            f"overnight: work {os.path.basename(record_dir)} started in {work_dir}\n"
            f"overnight: state and log in {record_dir}/\n"
        ),
        "",
    )


def test_a_started_work_is_carried_through_after_overnight_returns(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a work whose first run ends with no error
    When the user starts it by overnight
    Then, after overnight returns, the work runs its prompt with its tools in its folder, and is
    recorded as done after 1 run."""
    double.answer(claude_double.DONE)

    overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)

    state = ended(the_record_dir(home))
    call = double.calls()[0]
    assert (state, call["args"][:-1], call["stdin"], call["cwd"]) == (
        {"status": "done", "dir": work_dir, "session_id": call["args"][-1], "runs": 1},
        ["-p", "--output-format", "json", "--allowed-tools", TOOLS, "--session-id"],
        PROMPT,
        work_dir,
    )


def test_a_started_work_runs_in_a_session_apart_from_the_one_that_starts_it(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a work to run
    When the user starts it by overnight
    Then Claude Code runs in a session of processes apart from the one that started overnight, so
    that closing Claude Code doesn't stop it."""
    double.answer(claude_double.DONE)

    overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)

    ended(the_record_dir(home))
    assert double.calls()[0]["sid"] != os.getsid(0)


def test_a_started_work_writes_its_errors_to_its_log(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a started work that waits for its retry after the usage limit
    When the work is interrupted
    Then its log ends with the error that stopped it."""
    double.answer(claude_double.LIMIT)
    overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)
    record_dir = the_record_dir(home)
    logged(record_dir, "Retry 1 of 14")

    os.kill(double.calls()[0]["sid"], signal.SIGINT)

    assert logged(record_dir, "KeyboardInterrupt").splitlines()[-1] == "KeyboardInterrupt"


def test_an_interrupted_queue_stops_though_its_work_waits_for_a_retry(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a started work that waits 5 minutes for its retry after the usage limit
    When the queue's process is interrupted
    Then it ends at once, leaving the queue to the next runner."""
    double.answer(claude_double.LIMIT)
    overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)
    logged(the_record_dir(home), "Retry 1 of 14")

    os.kill(double.calls()[0]["sid"], signal.SIGINT)

    wait_until_the_stopped_runners_process_lets_go()


def test_a_queue_whose_process_was_killed_goes_on_when_resumed(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a queue whose process was killed, with no chance to clean up, as its work waited for
    a retry
    When the user runs `overnight` with no work given
    Then the work goes on and is done after 2 runs."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED)
    overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)
    record_dir = the_record_dir(home)
    logged(record_dir, "Retry 1 of 14")
    os.kill(double.calls()[0]["sid"], signal.SIGKILL)
    wait_until_the_stopped_runners_process_lets_go()

    overnight()

    assert ended(record_dir)["runs"] == 2


def test_a_queue_whose_process_fails_before_it_takes_a_work_writes_the_error_to_the_first_log(
    double: claude_double.Double, work_dir: str, tmp_path: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Given a stopped queue of one waiting work, and a plugin whose code the queue's process
    can't import
    When overnight resumes the queue
    Then the work's log holds the import's error."""
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)
    plugin = tmp_path / "broken-plugin"
    (plugin / ".claude-plugin").mkdir(parents=True)
    (plugin / ".claude-plugin" / "plugin.json").write_text('{"version": "0.1.0"}', "utf-8")

    monkeypatch.chdir(tmp_path)

    command.main([], str(plugin))

    assert "No module named 'overnight'" in logged(shop, "ModuleNotFoundError")


def test_a_work_added_while_the_queue_runs_as_many_as_its_count_waits_its_turn(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a work started with `--jobs 1`, which waits for its retry after the usage limit
    When the user adds a second work by overnight with no `--jobs`
    Then overnight prints that the second work waits its turn, and the folder of its state and
    log, and the second work is recorded as waiting, with no runs."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    started = overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--jobs", "1", PROMPT)
    logged(record_dir_of(started), "Retry 1 of 14")

    ran = overnight("--dir", api_dir, "--allowed-tools", TOOLS, API)

    record_dir = record_dir_of(ran)
    seen = (ran.returncode, ran.stdout, state_of(record_dir))
    finish_the_queue_so_no_runner_outlives_the_case(double, record_dir)
    assert seen == (
        0,
        (
            f"overnight: work {os.path.basename(record_dir)} waits its turn, to run in {api_dir}\n"
            f"overnight: state and log in {record_dir}/\n"
        ),
        {"status": "waiting", "dir": api_dir, "session_id": None, "runs": 0},
    )


def test_a_work_added_as_the_one_before_may_be_ending_runs_to_its_end(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a started work whose first run ends with no error
    When the user adds a second work at once, as the first may be ending
    Then each runs once in its folder, and is done after 1 run."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)

    api = overnight("--dir", api_dir, "--allowed-tools", TOOLS, API)

    assert (
        ended(record_dir_of(shop))["runs"],
        ended(record_dir_of(api))["runs"],
        sorted(cwds(double)),
    ) == (1, 1, sorted([work_dir, api_dir]))


def test_the_works_a_stopped_night_leaves_waiting_run_once_the_queue_goes_on(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a night's queue of ten works that stopped, as the computer does, with the first four
    done, the fifth running after 1 run in a conversation, and the five after it waiting
    When the user runs `overnight` with no work given
    Then it prints that the queue goes on with 6 works, the fifth goes on in its conversation, the
    five after it each run once in their folders, and each is done."""
    double.answer(*[claude_double.DONE] * 5)
    dirs = folders(str(tmp_path), 10)
    double.answer_in(dirs[4], claude_double.RESUMED)
    added = [add_to_queue_without_a_runner(d, PROMPT, 7) for d in dirs]
    record.write(added[0], record.State("done", dirs[0], claude_double.SESSION_ID, 1))
    record.write(added[1], record.State("done", dirs[1], claude_double.SESSION_ID, 1))
    record.write(added[2], record.State("done", dirs[2], claude_double.SESSION_ID, 1))
    record.write(added[3], record.State("done", dirs[3], claude_double.SESSION_ID, 1))
    record.write(added[4], record.State("running", dirs[4], claude_double.SESSION_ID, 1))

    ran = overnight()

    ends = [ended(record_dir) for record_dir in added]
    fifth = [call["args"][-2:] for call in double.calls() if call["cwd"] == dirs[4]]
    assert (
        ran.stdout,
        [(end["status"], end["runs"]) for end in ends],
        sorted(cwds(double)),
        fifth,
    ) == (
        "overnight: the queue goes on with 6 works\n",
        [("done", 1)] * 4 + [("done", 2)] + [("done", 1)] * 5,
        dirs[4:],
        [["--resume", claude_double.SESSION_ID]],
    )


def test_overnight_with_no_work_given_says_the_queue_of_one_work_goes_on(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a stopped queue of one waiting work
    When the user runs `overnight` with no work given
    Then it prints that the queue goes on with 1 work, and the work is done."""
    double.answer(claude_double.DONE)
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)

    ran = overnight()

    assert (ran.stdout, ended(shop)["status"]) == (
        "overnight: the queue goes on with 1 work\n",
        "done",
    )


def test_overnight_with_no_work_given_and_none_in_the_queue_says_so(
    double: claude_double.Double,
) -> None:
    """Given a queue that holds no work
    When the user runs `overnight` with no work given
    Then it prints that the queue holds no work, exits 0, and runs nothing."""
    ran = overnight()

    assert (ran.returncode, ran.stdout, ran.stderr, double.calls()) == (
        0,
        "overnight: the queue holds no work\n",
        "",
        [],
    )


def test_a_work_added_with_jobs_1_to_a_stopped_queue_runs_after_the_works_waiting(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a stopped queue of one waiting work
    When the user adds a second work by overnight with `--jobs 1`
    Then overnight prints that the second waits its turn, the waiting work runs, then the second,
    and each is done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)

    ran = overnight("--dir", api_dir, "--allowed-tools", TOOLS, "--jobs", "1", API)

    api = record_dir_of(ran)
    assert (
        ran.stdout.splitlines()[0],
        ended(shop)["status"],
        ended(api)["status"],
        cwds(double),
    ) == (
        f"overnight: work {os.path.basename(api)} waits its turn, to run in {api_dir}",
        "done",
        "done",
        [work_dir, api_dir],
    )


def test_a_work_added_beside_fewer_works_than_the_count_starts(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a stopped queue, given no count, of one waiting work
    When the user adds a second work in another folder by overnight
    Then overnight prints that the second started, and each is done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)

    ran = overnight("--dir", api_dir, "--allowed-tools", TOOLS, API)

    api = record_dir_of(ran)
    assert (ran.stdout.splitlines()[0], ended(shop)["status"], ended(api)["status"]) == (
        f"overnight: work {os.path.basename(api)} started in {api_dir}",
        "done",
        "done",
    )


def test_a_work_added_where_a_work_waits_to_run_in_its_folder_waits_its_turn(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a stopped queue, given no count, of one waiting work
    When the user adds a second work in the same folder by overnight
    Then overnight prints that the second waits its turn, and each is done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)

    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, API)

    second = record_dir_of(ran)
    assert (ran.stdout.splitlines()[0], ended(shop)["status"], ended(second)["status"]) == (
        f"overnight: work {os.path.basename(second)} waits its turn, to run in {work_dir}",
        "done",
        "done",
    )


def test_jobs_given_with_a_work_is_kept_for_the_works_after_it(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a work added by overnight with `--jobs 1`
    When the user adds a second work with no `--jobs`
    Then the queue still runs 1 work at once, and each work is done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--jobs", "1", PROMPT)

    api = overnight("--dir", api_dir, "--allowed-tools", TOOLS, API)

    assert (jobs(), ended(record_dir_of(shop))["status"], ended(record_dir_of(api))["status"]) == (
        1,
        "done",
        "done",
    )


def test_jobs_with_no_work_given_keeps_the_count_and_resumes_the_queue(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a stopped queue of one waiting work
    When the user runs `overnight --jobs 2` with no work given
    Then it prints that the queue goes on with 1 work, the queue runs 2 works at once, and the
    work is done."""
    double.answer(claude_double.DONE)
    shop = add_to_queue_without_a_runner(work_dir, PROMPT, 7)

    ran = overnight("--jobs", "2")

    assert (ran.stdout, jobs(), ended(shop)["status"]) == (
        "overnight: the queue goes on with 1 work\n",
        2,
        "done",
    )


@pytest.mark.parametrize("count", ["0", "-1", "two"], ids=["0", "below 0", "not a number"])
def test_refuses_jobs_that_arent_a_whole_number_from_1(
    count: str, work_dir: str, home: str
) -> None:
    """Given a work started with `--jobs 0`, `--jobs -1`, or `--jobs two`
    When overnight reads its arguments
    Then it says what `--jobs` takes, exits 2, and adds no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, f"--jobs={count}", PROMPT)

    assert refusal(ran, home) == (
        2,
        f'argument --jobs: must be a whole number from 1, not "{count}"',
    )


def test_dir_defaults_to_the_folder_overnight_is_started_in(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a work started with no `--dir`
    When overnight runs it
    Then the work runs in the folder that overnight was started in."""
    double.answer(claude_double.DONE)

    overnight("--allowed-tools", TOOLS, PROMPT, cwd=work_dir)

    assert (ended(the_record_dir(home))["dir"], double.calls()[0]["cwd"]) == (work_dir, work_dir)


def test_retries_sets_how_many_times_a_stopped_work_is_retried(
    double: claude_double.Double, work_dir: str, home: str
) -> None:
    """Given a work whose first run the usage limit stops
    When the user starts it with `--retries 0`
    Then the work is recorded as failed after 1 run, with no retry."""
    double.answer(claude_double.LIMIT)

    overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--retries", "0", PROMPT)

    assert ended(the_record_dir(home)) == {
        "status": "failed",
        "dir": work_dir,
        "session_id": double.calls()[0]["args"][-1],
        "runs": 1,
    }


def test_refuses_a_work_with_no_allowed_tools(work_dir: str, home: str) -> None:
    """Given a work started with no `--allowed-tools`
    When overnight reads its arguments
    Then it says `--allowed-tools` is required, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, PROMPT)

    assert refusal(ran, home) == (2, "the following arguments are required: --allowed-tools")


@pytest.mark.parametrize("tools", ["", " "], ids=["empty", "blanks alone"])
def test_refuses_empty_allowed_tools(tools: str, work_dir: str, home: str) -> None:
    """Given a work started with `--allowed-tools ""`, or of blanks alone
    When overnight reads its arguments
    Then it says `--allowed-tools` is empty, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", tools, PROMPT)

    assert refusal(ran, home) == (
        2,
        "--allowed-tools is empty: name the tools that Claude may use for the work",
    )


def test_refuses_a_dir_that_isnt_a_folder(work_dir: str, home: str) -> None:
    """Given a work started with `--dir` naming no folder
    When overnight reads its arguments
    Then it names the `--dir` it was given, exits 2, and starts no work."""
    missing = os.path.join(work_dir, "gone")

    ran = overnight("--dir", missing, "--allowed-tools", TOOLS, PROMPT)

    assert refusal(ran, home) == (2, f"--dir {missing}: no such folder")


def test_refuses_retries_that_arent_a_whole_number(work_dir: str, home: str) -> None:
    """Given a work started with `--retries seven`
    When overnight reads its arguments
    Then it says what `--retries` takes, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--retries", "seven", PROMPT)

    assert refusal(ran, home) == (
        2,
        'argument --retries: must be a whole number from 0, not "seven"',
    )


def test_refuses_retries_below_0(work_dir: str, home: str) -> None:
    """Given a work started with `--retries -1`
    When overnight reads its arguments
    Then it says what `--retries` takes, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--retries=-1", PROMPT)

    assert refusal(ran, home) == (2, 'argument --retries: must be a whole number from 0, not "-1"')


@pytest.mark.parametrize(
    "at",
    ["24:00", "04:60", "4:30", "noon"],
    ids=["hour past 23", "minute past 59", "hour of one digit", "not a time"],
)
def test_refuses_an_at_that_isnt_a_time_of_day(at: str, work_dir: str, home: str) -> None:
    """Given a work started with `--at 24:00`, `--at 04:60`, `--at 4:30`, or `--at noon`
    When overnight reads its arguments
    Then it says what `--at` takes, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, "--at", at, PROMPT)

    assert refusal(ran, home) == (
        2,
        f'argument --at: must be a time of day as HH:MM, from 00:00 to 23:59, not "{at}"',
    )


@pytest.mark.parametrize(
    "option",
    [["--dir", "."], ["--allowed-tools", TOOLS], ["--retries", "3"], ["--at", "04:30"]],
    ids=["dir", "allowed tools", "retries", "at"],
)
def test_refuses_an_option_of_a_work_with_no_prompt(option: list[str], home: str) -> None:
    """Given an option of a work, `--dir`, `--allowed-tools`, `--retries`, or `--at`, with no
    prompt
    When overnight reads its arguments
    Then it says the prompt is missing, exits 2, and starts nothing."""
    ran = overnight(*option)

    assert refusal(ran, home) == (
        2,
        (
            "the prompt is missing: say what the work is, or give no option but --jobs to resume"
            " the queue"
        ),
    )


@pytest.mark.parametrize("prompt", ["", "  "], ids=["empty", "blanks alone"])
def test_refuses_an_empty_prompt(prompt: str, work_dir: str, home: str) -> None:
    """Given a work started with an empty prompt, or one of blanks alone
    When overnight reads its arguments
    Then it says the prompt is empty, exits 2, and starts no work."""
    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, prompt)

    assert refusal(ran, home) == (2, "the prompt is empty: say what the work is")


def test_refuses_to_start_where_no_claude_is_on_the_path(
    work_dir: str, home: str, monkeypatch: Any
) -> None:
    """Given a PATH that holds no claude
    When the user starts a work by overnight
    Then it says no claude is on the PATH, exits 2, and starts no work."""
    monkeypatch.setenv("PATH", without_claude(os.environ["PATH"]))

    ran = overnight("--dir", work_dir, "--allowed-tools", TOOLS, PROMPT)

    assert refusal(ran, home) == (
        2,
        "no claude is on the PATH: install Claude Code, or add its folder to the PATH",
    )


def test_refuses_to_resume_the_queue_where_no_claude_is_on_the_path(
    home: str, monkeypatch: Any
) -> None:
    """Given a PATH that holds no claude
    When the user runs `overnight` with no work given
    Then it says no claude is on the PATH, exits 2, and runs nothing."""
    monkeypatch.setenv("PATH", without_claude(os.environ["PATH"]))

    ran = overnight()

    assert refusal(ran, home) == (
        2,
        "no claude is on the PATH: install Claude Code, or add its folder to the PATH",
    )


def overnight(*args: str, cwd: str | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run([OVERNIGHT, *args], capture_output=True, text=True, cwd=cwd, check=False)


def jobs() -> int:
    with queue.held() as held:
        return held.jobs


def help_text_free_of_terminal_wrapping() -> str:
    ran = overnight("--help")
    assert ran.returncode == 0
    return " ".join(ran.stdout.split())


def the_record_dir(home: str) -> str:
    states = os.path.join(home, ".local", "state", "overnight")
    (name,) = [name for name in os.listdir(states) if os.path.isdir(os.path.join(states, name))]
    return os.path.join(states, name)


def record_dir_of(ran: subprocess.CompletedProcess[str]) -> str:
    return ran.stdout.splitlines()[-1].removeprefix("overnight: state and log in ").rstrip("/")


def ended(record_dir: str) -> dict[str, Any]:
    deadline = time.monotonic() + _FAR_PAST_ONE_RUN_SECONDS
    while time.monotonic() < deadline:
        state = state_of(record_dir)
        if state["status"] in ("done", "failed"):
            return state
        time.sleep(0.05)
    raise AssertionError(
        f"the work of {record_dir} still runs after {_FAR_PAST_ONE_RUN_SECONDS} seconds"
    )


def wait_until_the_stopped_runners_process_lets_go() -> None:
    deadline = time.monotonic() + _FAR_PAST_ONE_RUN_SECONDS
    with open(os.path.join(record.folder(), "runner.lock"), "a", encoding="utf-8") as lock:
        while time.monotonic() < deadline:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                time.sleep(0.05)
                continue
            fcntl.flock(lock, fcntl.LOCK_UN)
            return
    raise AssertionError(
        f"a runner still holds the queue after {_FAR_PAST_ONE_RUN_SECONDS} seconds"
    )


def logged(record_dir: str, text: str) -> str:
    deadline = time.monotonic() + _FAR_PAST_ONE_RUN_SECONDS
    while time.monotonic() < deadline:
        log = log_of(record_dir)
        if text in log:
            return log
        time.sleep(0.05)
    raise AssertionError(
        f"the log in {record_dir} still lacks {text!r} after {_FAR_PAST_ONE_RUN_SECONDS} seconds"
    )


def finish_the_queue_so_no_runner_outlives_the_case(
    double: claude_double.Double, last_record_dir: str
) -> None:
    os.kill(double.calls()[0]["sid"], signal.SIGINT)
    wait_until_the_stopped_runners_process_lets_go()
    overnight()
    ended(last_record_dir)


def refusal(ran: subprocess.CompletedProcess[str], home: str) -> tuple[int, str]:
    assert (ran.stdout, os.path.exists(os.path.join(home, ".local", "state"))) == ("", False)
    return ran.returncode, ran.stderr.splitlines()[-1].removeprefix("overnight: error: ")


def without_claude(path: str) -> str:
    folders = path.split(os.pathsep)
    return os.pathsep.join(f for f in folders if not os.path.exists(os.path.join(f, "claude")))
